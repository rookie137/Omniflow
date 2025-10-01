const database = require('../config/database');
const logger = require('../config/logger');
const TwilioService = require('./twilioService');
const SendGridService = require('./sendgridService');

class JourneyExecutionService {
  constructor() {
    this.activeExecutions = new Map(); // Track active journey executions
    this.scheduledJobs = new Map(); // Track scheduled jobs for cleanup
  }

  /**
   * Trigger a journey for a customer
   * @param {string} triggerEvent - The event that triggered the journey
   * @param {number} customerId - The customer ID
   * @param {object} context - Additional context data for template replacement
   */
  async triggerJourney(triggerEvent, customerId, context = {}) {
    try {
      logger.info('Journey trigger requested', {
        triggerEvent,
        customerId,
        contextKeys: Object.keys(context)
      });

      // Find active journey for this trigger event
      const journeyResult = await database.query(
        'SELECT * FROM journeys WHERE trigger_event = $1 AND is_active = true',
        [triggerEvent]
      );

      if (journeyResult.rows.length === 0) {
        logger.info('No active journey found for trigger event', { triggerEvent });
        return;
      }

      const journey = journeyResult.rows[0];

      // Check if customer already has an active execution for this journey
      const existingExecution = await database.query(
        `SELECT * FROM journey_executions 
         WHERE journey_id = $1 AND customer_id = $2 AND status = 'active'
         ORDER BY started_at DESC LIMIT 1`,
        [journey.id, customerId]
      );

      if (existingExecution.rows.length > 0) {
        logger.info('Customer already has active execution for this journey', {
          journeyId: journey.id,
          customerId,
          executionId: existingExecution.rows[0].id
        });
        return;
      }

      // Get journey steps
      const stepsResult = await database.query(
        'SELECT * FROM journey_steps WHERE journey_id = $1 ORDER BY step_order',
        [journey.id]
      );

      if (stepsResult.rows.length === 0) {
        logger.warn('Journey has no steps', { journeyId: journey.id });
        return;
      }

      const steps = stepsResult.rows;

      // Create journey execution record
      const executionResult = await database.query(
        `INSERT INTO journey_executions (journey_id, customer_id, status, current_step)
         VALUES ($1, $2, 'active', 1)
         RETURNING *`,
        [journey.id, customerId]
      );

      const execution = executionResult.rows[0];

      logger.info('Journey execution started', {
        executionId: execution.id,
        journeyId: journey.id,
        customerId,
        stepCount: steps.length
      });

      // Start executing steps
      await this.executeJourneySteps(execution, steps, context);

      return execution;
    } catch (error) {
      logger.error('Error triggering journey:', error);
      throw error;
    }
  }

  /**
   * Execute journey steps with proper scheduling
   * @param {object} execution - Journey execution record
   * @param {array} steps - Array of journey steps
   * @param {object} context - Context data for template replacement
   */
  async executeJourneySteps(execution, steps, context) {
    try {
      const executionKey = `${execution.journey_id}_${execution.customer_id}_${execution.id}`;
      this.activeExecutions.set(executionKey, execution);

      for (let i = 0; i < steps.length; i++) {
        const step = steps[i];
        const stepNumber = i + 1;

        logger.info('Scheduling journey step', {
          executionId: execution.id,
          stepNumber,
          channel: step.channel,
          delaySeconds: step.delay_seconds
        });

        // Schedule step execution
        const timeoutId = setTimeout(async () => {
          try {
            await this.executeStep(execution, step, stepNumber, context);
          } catch (error) {
            logger.error('Error executing journey step:', {
              executionId: execution.id,
              stepNumber,
              error: error.message
            });
          }
        }, step.delay_seconds * 1000);

        // Store timeout ID for potential cleanup
        const jobKey = `${executionKey}_step_${stepNumber}`;
        this.scheduledJobs.set(jobKey, timeoutId);
      }
    } catch (error) {
      logger.error('Error executing journey steps:', error);
      throw error;
    }
  }

  /**
   * Execute a single journey step
   * @param {object} execution - Journey execution record
   * @param {object} step - Journey step to execute
   * @param {number} stepNumber - Current step number
   * @param {object} context - Context data for template replacement
   */
  async executeStep(execution, step, stepNumber, context) {
    try {
      logger.info('Executing journey step', {
        executionId: execution.id,
        stepNumber,
        channel: step.channel
      });

      // Check if execution is still active
      const currentExecution = await database.query(
        'SELECT * FROM journey_executions WHERE id = $1',
        [execution.id]
      );

      if (currentExecution.rows.length === 0 || currentExecution.rows[0].status !== 'active') {
        logger.info('Journey execution no longer active, skipping step', {
          executionId: execution.id,
          stepNumber
        });
        return;
      }

      // Get customer data for template replacement
      const customerResult = await database.query(
        'SELECT * FROM customers WHERE id = $1',
        [execution.customer_id]
      );

      if (customerResult.rows.length === 0) {
        logger.error('Customer not found for journey execution', {
          executionId: execution.id,
          customerId: execution.customer_id
        });
        return;
      }

      const customer = customerResult.rows[0];

      // Prepare template context
      const templateContext = {
        customer,
        name: customer.name || 'Customer',
        email: customer.email,
        phone: customer.phone_number,
        ...context
      };

      // Replace placeholders in message template
      const message = this.replacePlaceholders(step.message_template, templateContext);

      // Send message based on channel
      let messageResult;
      switch (step.channel) {
        case 'whatsapp':
          messageResult = await this.sendWhatsAppMessage(customer, message);
          break;
        case 'email':
          messageResult = await this.sendEmailMessage(customer, message);
          break;
        case 'sms':
          messageResult = await this.sendSMSMessage(customer, message);
          break;
        default:
          logger.warn('Unsupported channel for journey step', {
            channel: step.channel,
            executionId: execution.id,
            stepNumber
          });
          return;
      }

      // Update execution progress
      await database.query(
        'UPDATE journey_executions SET current_step = $1 WHERE id = $2',
        [stepNumber, execution.id]
      );

      // Store message in database
      await this.storeJourneyMessage(execution.customer_id, step.channel, message, messageResult);

      logger.info('Journey step executed successfully', {
        executionId: execution.id,
        stepNumber,
        channel: step.channel,
        messageLength: message.length
      });

      // Check if this was the last step
      const totalSteps = await database.query(
        'SELECT COUNT(*) FROM journey_steps WHERE journey_id = $1',
        [execution.journey_id]
      );

      if (stepNumber >= parseInt(totalSteps.rows[0].count)) {
        await this.completeJourneyExecution(execution.id);
      }
    } catch (error) {
      logger.error('Error executing journey step:', {
        executionId: execution.id,
        stepNumber,
        error: error.message
      });
      
      // Mark execution as failed
      await database.query(
        `UPDATE journey_executions 
         SET status = 'failed' 
         WHERE id = $1`,
        [execution.id]
      );
    }
  }

  /**
   * Replace placeholders in message template
   * @param {string} template - Message template with placeholders
   * @param {object} context - Context data for replacement
   * @returns {string} - Message with placeholders replaced
   */
  replacePlaceholders(template, context) {
    let message = template;

    // Replace simple placeholders like {name}, {email}
    message = message.replace(/\{(\w+)\}/g, (match, key) => {
      return context[key] || match;
    });

    // Replace nested placeholders like {customer.name}
    message = message.replace(/\{(\w+)\.(\w+)\}/g, (match, obj, key) => {
      return (context[obj] && context[obj][key]) || match;
    });

    // Replace array access like {cart_items.0.name}
    message = message.replace(/\{(\w+)\.(\d+)\.(\w+)\}/g, (match, obj, index, key) => {
      return (context[obj] && context[obj][index] && context[obj][index][key]) || match;
    });

    return message;
  }

  /**
   * Send WhatsApp message
   * @param {object} customer - Customer record
   * @param {string} message - Message to send
   */
  async sendWhatsAppMessage(customer, message) {
    try {
      if (!customer.phone_number) {
        throw new Error('Customer has no phone number for WhatsApp');
      }

      const result = await TwilioService.sendWhatsAppMessage(customer.phone_number, message);
      
      logger.info('WhatsApp message sent via journey', {
        customerId: customer.id,
        phone: customer.phone_number,
        messageSid: result.sid
      });

      return result;
    } catch (error) {
      logger.error('Failed to send WhatsApp message in journey:', error);
      throw error;
    }
  }

  /**
   * Send email message
   * @param {object} customer - Customer record
   * @param {string} message - Message to send
   */
  async sendEmailMessage(customer, message) {
    try {
      if (!customer.email) {
        throw new Error('Customer has no email address');
      }

      const result = await SendGridService.sendEmail({
        to: customer.email,
        subject: 'Message from Omni-Flow',
        text: message,
        html: message.replace(/\n/g, '<br>')
      });

      logger.info('Email sent via journey', {
        customerId: customer.id,
        email: customer.email,
        messageId: result.messageId
      });

      return result;
    } catch (error) {
      logger.error('Failed to send email in journey:', error);
      throw error;
    }
  }

  /**
   * Send SMS message
   * @param {object} customer - Customer record
   * @param {string} message - Message to send
   */
  async sendSMSMessage(customer, message) {
    try {
      if (!customer.phone_number) {
        throw new Error('Customer has no phone number for SMS');
      }

      const result = await TwilioService.sendSMS(customer.phone_number, message);
      
      logger.info('SMS sent via journey', {
        customerId: customer.id,
        phone: customer.phone_number,
        messageSid: result.sid
      });

      return result;
    } catch (error) {
      logger.error('Failed to send SMS in journey:', error);
      throw error;
    }
  }

  /**
   * Store journey message in database
   * @param {number} customerId - Customer ID
   * @param {string} channel - Communication channel
   * @param {string} message - Message content
   * @param {object} result - Result from communication service
   */
  async storeJourneyMessage(customerId, channel, message, result) {
    try {
      // Find or create conversation
      let conversation = await database.query(
        'SELECT * FROM conversations WHERE customer_id = $1 AND channel = $2',
        [customerId, channel]
      );

      if (conversation.rows.length === 0) {
        const createResult = await database.query(
          `INSERT INTO conversations (customer_id, channel)
           VALUES ($1, $2)
           RETURNING *`,
          [customerId, channel]
        );
        conversation = createResult;
      }

      const conversationId = conversation.rows[0].id;

      // Store message
      await database.query(
        `INSERT INTO messages (conversation_id, content, direction, sender_type, status)
         VALUES ($1, $2, 'outbound', 'system', 'delivered')`,
        [conversationId, message]
      );

      // Update conversation last message time
      await database.query(
        'UPDATE conversations SET last_message_at = NOW() WHERE id = $1',
        [conversationId]
      );
    } catch (error) {
      logger.error('Error storing journey message:', error);
      // Don't throw - message was sent successfully
    }
  }

  /**
   * Complete journey execution
   * @param {number} executionId - Journey execution ID
   */
  async completeJourneyExecution(executionId) {
    try {
      await database.query(
        `UPDATE journey_executions 
         SET status = 'completed', completed_at = NOW()
         WHERE id = $1`,
        [executionId]
      );

      logger.info('Journey execution completed', { executionId });

      // Clean up from active executions
      for (const [key, execution] of this.activeExecutions.entries()) {
        if (execution.id === executionId) {
          this.activeExecutions.delete(key);
          break;
        }
      }
    } catch (error) {
      logger.error('Error completing journey execution:', error);
    }
  }

  /**
   * Cancel journey execution
   * @param {number} executionId - Journey execution ID
   */
  async cancelJourneyExecution(executionId) {
    try {
      await database.query(
        `UPDATE journey_executions 
         SET status = 'cancelled'
         WHERE id = $1`,
        [executionId]
      );

      logger.info('Journey execution cancelled', { executionId });

      // Clean up scheduled jobs
      for (const [key, timeoutId] of this.scheduledJobs.entries()) {
        if (key.includes(`_${executionId}_`)) {
          clearTimeout(timeoutId);
          this.scheduledJobs.delete(key);
        }
      }

      // Clean up from active executions
      for (const [key, execution] of this.activeExecutions.entries()) {
        if (execution.id === executionId) {
          this.activeExecutions.delete(key);
          break;
        }
      }
    } catch (error) {
      logger.error('Error cancelling journey execution:', error);
    }
  }

  /**
   * Get active journey executions
   */
  getActiveExecutions() {
    return Array.from(this.activeExecutions.values());
  }

  /**
   * Cleanup method for graceful shutdown
   */
  cleanup() {
    // Clear all scheduled jobs
    for (const timeoutId of this.scheduledJobs.values()) {
      clearTimeout(timeoutId);
    }
    this.scheduledJobs.clear();
    this.activeExecutions.clear();
    
    logger.info('Journey execution service cleaned up');
  }
}

module.exports = new JourneyExecutionService();
