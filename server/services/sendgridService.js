const sgMail = require('@sendgrid/mail');
const logger = require('../config/logger');

class SendGridService {
  constructor() {
    this.isInitialized = false;
    this.fromEmail = process.env.SENDGRID_VERIFIED_EMAIL;
    this.demoMode = process.env.DEMO_MODE === 'true';
    this.mockExternalApis = process.env.MOCK_EXTERNAL_APIS === 'true';
    this.initialize();
  }

  initialize() {
    try {
      const apiKey = process.env.SENDGRID_API_KEY;

      if (!apiKey) {
        logger.warn('SendGrid API key not configured - Email services will be unavailable');
        return;
      }

      if (!this.fromEmail) {
        logger.warn('SendGrid verified email not configured - Email services will be unavailable');
        return;
      }

      if (this.demoMode || this.mockExternalApis) {
        this.isInitialized = true;
        logger.info('SendGrid service initialized in DEMO MODE - API calls will be mocked');
        return;
      }

      sgMail.setApiKey(apiKey);
      this.isInitialized = true;
      
      logger.info('SendGrid service initialized successfully', {
        fromEmail: this.fromEmail
      });
    } catch (error) {
      logger.error('Failed to initialize SendGrid service:', error);
    }
  }

  /**
   * Send a single email
   * @param {object} emailData - Email data
   * @param {string} emailData.to - Recipient email address
   * @param {string} emailData.subject - Email subject
   * @param {string} emailData.text - Plain text content
   * @param {string} emailData.html - HTML content (optional)
   * @param {string} emailData.from - Sender email (optional, uses default)
   * @param {array} emailData.attachments - Attachments (optional)
   * @returns {Promise<object>} - SendGrid response
   */
  async sendEmail(emailData) {
    try {
      if (!this.isInitialized) {
        throw new Error('SendGrid service not initialized');
      }

      // Return mock response in demo mode
      if (this.demoMode || this.mockExternalApis) {
        return this.createMockEmailResponse(emailData);
      }

      const { to, subject, text, html, from, attachments, ...otherOptions } = emailData;

      if (!to || !subject || (!text && !html)) {
        throw new Error('Missing required email fields: to, subject, and text/html');
      }

      logger.info('Sending email', {
        to,
        subject,
        from: from || this.fromEmail,
        hasHtml: !!html,
        hasAttachments: !!(attachments && attachments.length > 0)
      });

      const msg = {
        to,
        from: from || this.fromEmail,
        subject,
        text,
        html,
        attachments,
        ...otherOptions
      };

      const response = await sgMail.send(msg);

      logger.info('Email sent successfully', {
        to,
        subject,
        messageId: response[0].headers['x-message-id'],
        statusCode: response[0].statusCode
      });

      return {
        success: true,
        messageId: response[0].headers['x-message-id'],
        statusCode: response[0].statusCode
      };
    } catch (error) {
      logger.error('Failed to send email:', {
        error: error.message,
        to: emailData.to,
        subject: emailData.subject,
        code: error.code,
        response: error.response?.body
      });
      throw error;
    }
  }

  /**
   * Send multiple emails
   * @param {array} emails - Array of email data objects
   * @returns {Promise<array>} - Array of results
   */
  async sendMultipleEmails(emails) {
    try {
      if (!this.isInitialized) {
        throw new Error('SendGrid service not initialized');
      }

      if (!Array.isArray(emails) || emails.length === 0) {
        throw new Error('Emails must be a non-empty array');
      }

      logger.info('Sending multiple emails', {
        count: emails.length
      });

      const results = [];

      for (const emailData of emails) {
        try {
          const result = await this.sendEmail(emailData);
          results.push({ success: true, ...result, email: emailData.to });
        } catch (error) {
          results.push({ 
            success: false, 
            error: error.message, 
            email: emailData.to 
          });
        }
      }

      const successCount = results.filter(r => r.success).length;
      const failureCount = results.length - successCount;

      logger.info('Multiple emails processed', {
        total: emails.length,
        successful: successCount,
        failed: failureCount
      });

      return results;
    } catch (error) {
      logger.error('Failed to send multiple emails:', error);
      throw error;
    }
  }

  /**
   * Send email with template
   * @param {object} emailData - Email data
   * @param {string} emailData.to - Recipient email address
   * @param {string} emailData.templateId - SendGrid template ID
   * @param {object} emailData.dynamicTemplateData - Template data
   * @param {string} emailData.from - Sender email (optional)
   * @returns {Promise<object>} - SendGrid response
   */
  async sendTemplateEmail(emailData) {
    try {
      if (!this.isInitialized) {
        throw new Error('SendGrid service not initialized');
      }

      const { to, templateId, dynamicTemplateData, from, ...otherOptions } = emailData;

      if (!to || !templateId) {
        throw new Error('Missing required fields: to, templateId');
      }

      logger.info('Sending template email', {
        to,
        templateId,
        from: from || this.fromEmail,
        hasTemplateData: !!dynamicTemplateData
      });

      const msg = {
        to,
        from: from || this.fromEmail,
        templateId,
        dynamicTemplateData: dynamicTemplateData || {},
        ...otherOptions
      };

      const response = await sgMail.send(msg);

      logger.info('Template email sent successfully', {
        to,
        templateId,
        messageId: response[0].headers['x-message-id'],
        statusCode: response[0].statusCode
      });

      return {
        success: true,
        messageId: response[0].headers['x-message-id'],
        statusCode: response[0].statusCode
      };
    } catch (error) {
      logger.error('Failed to send template email:', {
        error: error.message,
        to: emailData.to,
        templateId: emailData.templateId,
        code: error.code,
        response: error.response?.body
      });
      throw error;
    }
  }

  /**
   * Send transactional email (common patterns)
   * @param {string} type - Email type (welcome, reset_password, order_confirmation, etc.)
   * @param {string} to - Recipient email
   * @param {object} data - Data for email content
   * @returns {Promise<object>} - SendGrid response
   */
  async sendTransactionalEmail(type, to, data = {}) {
    try {
      const templates = this.getTransactionalTemplates();
      
      if (!templates[type]) {
        throw new Error(`Unknown transactional email type: ${type}`);
      }

      const template = templates[type];
      const subject = this.replacePlaceholders(template.subject, data);
      const text = this.replacePlaceholders(template.text, data);
      const html = this.replacePlaceholders(template.html, data);

      return await this.sendEmail({
        to,
        subject,
        text,
        html
      });
    } catch (error) {
      logger.error('Failed to send transactional email:', {
        error: error.message,
        type,
        to
      });
      throw error;
    }
  }

  /**
   * Get transactional email templates
   * @returns {object} - Email templates
   */
  getTransactionalTemplates() {
    return {
      welcome: {
        subject: 'Welcome to Omni-Flow, {name}!',
        text: `Hi {name},

Welcome to Omni-Flow! We're excited to have you on board.

Your account has been created successfully and you can now start managing your customer conversations across all channels.

If you have any questions, feel free to reach out to our support team.

Best regards,
The Omni-Flow Team`,
        html: `
          <h2>Welcome to Omni-Flow, {name}!</h2>
          <p>We're excited to have you on board.</p>
          <p>Your account has been created successfully and you can now start managing your customer conversations across all channels.</p>
          <p>If you have any questions, feel free to reach out to our support team.</p>
          <p>Best regards,<br>The Omni-Flow Team</p>
        `
      },
      order_confirmation: {
        subject: 'Order Confirmation #{order_number}',
        text: `Hi {name},

Thank you for your order! Your order #{order_number} has been confirmed.

Order Details:
- Order Number: {order_number}
- Total: {order_total}
- Items: {item_count} items

We'll send you another email when your order ships.

Best regards,
The Team`,
        html: `
          <h2>Order Confirmation #{order_number}</h2>
          <p>Hi {name},</p>
          <p>Thank you for your order! Your order #{order_number} has been confirmed.</p>
          <h3>Order Details:</h3>
          <ul>
            <li>Order Number: {order_number}</li>
            <li>Total: {order_total}</li>
            <li>Items: {item_count} items</li>
          </ul>
          <p>We'll send you another email when your order ships.</p>
          <p>Best regards,<br>The Team</p>
        `
      },
      abandoned_cart: {
        subject: 'You left something in your cart!',
        text: `Hi {name},

We noticed you left some great items in your cart. Don't miss out!

Complete your purchase now and get {discount}% off with code: {discount_code}

Cart Total: {cart_total}

Complete your order here: {cart_url}

Best regards,
The Team`,
        html: `
          <h2>You left something in your cart!</h2>
          <p>Hi {name},</p>
          <p>We noticed you left some great items in your cart. Don't miss out!</p>
          <p><strong>Complete your purchase now and get {discount}% off with code: {discount_code}</strong></p>
          <p>Cart Total: {cart_total}</p>
          <p><a href="{cart_url}" style="background-color: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Complete Your Order</a></p>
          <p>Best regards,<br>The Team</p>
        `
      }
    };
  }

  /**
   * Replace placeholders in text
   * @param {string} text - Text with placeholders
   * @param {object} data - Data for replacement
   * @returns {string} - Text with placeholders replaced
   */
  replacePlaceholders(text, data) {
    let result = text;
    
    for (const [key, value] of Object.entries(data)) {
      const placeholder = `{${key}}`;
      result = result.replace(new RegExp(placeholder, 'g'), value || '');
    }
    
    return result;
  }

  /**
   * Validate email address
   * @param {string} email - Email address to validate
   * @returns {boolean} - Whether email is valid
   */
  isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  /**
   * Check if SendGrid service is available
   * @returns {boolean} - Whether service is available
   */
  isAvailable() {
    return this.isInitialized;
  }

  /**
   * Get service status
   * @returns {object} - Service status information
   */
  getStatus() {
    return {
      available: this.isAvailable(),
      fromEmail: this.fromEmail,
      apiKeyConfigured: !!process.env.SENDGRID_API_KEY
    };
  }

  /**
   * Test connection to SendGrid
   * @returns {Promise<boolean>} - Whether connection test passed
   */
  async testConnection() {
    try {
      if (!this.isInitialized) {
        return false;
      }

      // Send a test email to the configured from address
      await this.sendEmail({
        to: this.fromEmail,
        subject: 'Omni-Flow SendGrid Connection Test',
        text: 'This is a test email to verify SendGrid connection.',
        html: '<p>This is a test email to verify SendGrid connection.</p>'
      });

      logger.info('SendGrid connection test successful');
      return true;
    } catch (error) {
      logger.error('SendGrid connection test failed:', error);
      return false;
    }
  }

  /**
   * Create mock email response for demo mode
   * @param {object} emailData - Email data
   * @returns {object} - Mock SendGrid response
   */
  createMockEmailResponse(emailData) {
    const mockMessageId = `${Math.random().toString(36).substring(2, 15)}.${Date.now()}@demo.sendgrid.net`;
    
    logger.info('[DEMO MODE] Mock email sent', {
      to: emailData.to,
      subject: emailData.subject,
      from: emailData.from || this.fromEmail,
      mockMessageId
    });

    return {
      statusCode: 202,
      body: '',
      headers: {
        'x-message-id': mockMessageId
      }
    };
  }
}

module.exports = new SendGridService();
