const express = require('express');
const Joi = require('joi');
const database = require('../config/database');
const logger = require('../config/logger');
const TwilioService = require('../services/twilioService');
const SendGridService = require('../services/sendgridService');

const router = express.Router();

// Validation schemas
const messageSchema = Joi.object({
  conversation_id: Joi.number().integer().required(),
  content: Joi.string().min(1).required(),
  direction: Joi.string().valid('inbound', 'outbound').required(),
  sender_type: Joi.string().valid('customer', 'agent', 'system').default('agent')
});

const sendMessageSchema = Joi.object({
  conversation_id: Joi.number().integer().required(),
  content: Joi.string().min(1).required(),
  channel: Joi.string().valid('whatsapp', 'email', 'sms', 'web_chat').required()
});

// GET /api/messages - Get messages with pagination and filtering
router.get('/', async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 50, 
      conversation_id, 
      direction, 
      sender_type,
      search 
    } = req.query;
    
    const offset = (page - 1) * limit;

    let query = `
      SELECT m.*, c.channel, cu.name as customer_name, cu.email as customer_email
      FROM messages m
      JOIN conversations c ON m.conversation_id = c.id
      JOIN customers cu ON c.customer_id = cu.id
      WHERE 1=1
    `;
    
    const params = [];
    let paramCount = 0;

    if (conversation_id) {
      paramCount++;
      query += ` AND m.conversation_id = $${paramCount}`;
      params.push(conversation_id);
    }

    if (direction) {
      paramCount++;
      query += ` AND m.direction = $${paramCount}`;
      params.push(direction);
    }

    if (sender_type) {
      paramCount++;
      query += ` AND m.sender_type = $${paramCount}`;
      params.push(sender_type);
    }

    if (search) {
      paramCount++;
      query += ` AND m.content ILIKE $${paramCount}`;
      params.push(`%${search}%`);
    }

    query += `
      ORDER BY m.timestamp DESC
      LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}
    `;
    
    params.push(limit, offset);

    const result = await database.query(query, params);

    // Get total count for pagination
    let countQuery = `
      SELECT COUNT(*)
      FROM messages m
      JOIN conversations c ON m.conversation_id = c.id
      WHERE 1=1
    `;
    
    const countParams = [];
    let countParamCount = 0;

    if (conversation_id) {
      countParamCount++;
      countQuery += ` AND m.conversation_id = $${countParamCount}`;
      countParams.push(conversation_id);
    }

    if (direction) {
      countParamCount++;
      countQuery += ` AND m.direction = $${countParamCount}`;
      countParams.push(direction);
    }

    if (sender_type) {
      countParamCount++;
      countQuery += ` AND m.sender_type = $${countParamCount}`;
      countParams.push(sender_type);
    }

    if (search) {
      countParamCount++;
      countQuery += ` AND m.content ILIKE $${countParamCount}`;
      countParams.push(`%${search}%`);
    }

    const countResult = await database.query(countQuery, countParams);
    const totalCount = parseInt(countResult.rows[0].count);

    res.json({
      data: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: totalCount,
        pages: Math.ceil(totalCount / limit)
      }
    });

    logger.info('Messages retrieved', { 
      count: result.rows.length, 
      page, 
      limit,
      filters: { conversation_id, direction, sender_type, search }
    });
  } catch (error) {
    logger.error('Error retrieving messages:', error);
    res.status(500).json({
      error: {
        message: 'Failed to retrieve messages'
      }
    });
  }
});

// GET /api/messages/:id - Get specific message
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const result = await database.query(
      `SELECT m.*, c.channel, cu.name as customer_name, cu.email as customer_email
       FROM messages m
       JOIN conversations c ON m.conversation_id = c.id
       JOIN customers cu ON c.customer_id = cu.id
       WHERE m.id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: {
          message: 'Message not found'
        }
      });
    }

    res.json({ data: result.rows[0] });

    logger.info('Message retrieved', { messageId: id });
  } catch (error) {
    logger.error('Error retrieving message:', error);
    res.status(500).json({
      error: {
        message: 'Failed to retrieve message'
      }
    });
  }
});

// POST /api/messages - Create new message (store only)
router.post('/', async (req, res) => {
  try {
    const { error } = messageSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        error: {
          message: 'Validation failed',
          details: error.details.map(detail => detail.message)
        }
      });
    }

    const { conversation_id, content, direction, sender_type } = req.body;

    // Verify conversation exists
    const conversationResult = await database.query(
      'SELECT * FROM conversations WHERE id = $1',
      [conversation_id]
    );

    if (conversationResult.rows.length === 0) {
      return res.status(404).json({
        error: {
          message: 'Conversation not found'
        }
      });
    }

    // Create message
    const result = await database.query(
      `INSERT INTO messages (conversation_id, content, direction, sender_type)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [conversation_id, content, direction, sender_type]
    );

    // Update conversation last message time
    await database.query(
      'UPDATE conversations SET last_message_at = NOW() WHERE id = $1',
      [conversation_id]
    );

    res.status(201).json({ data: result.rows[0] });

    logger.info('Message created', { 
      messageId: result.rows[0].id,
      conversationId: conversation_id,
      direction,
      sender_type
    });
  } catch (error) {
    logger.error('Error creating message:', error);
    res.status(500).json({
      error: {
        message: 'Failed to create message'
      }
    });
  }
});

// POST /api/messages/send - Send message through appropriate channel
router.post('/send', async (req, res) => {
  try {
    const { error } = sendMessageSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        error: {
          message: 'Validation failed',
          details: error.details.map(detail => detail.message)
        }
      });
    }

    const { conversation_id, content, channel } = req.body;

    // Get conversation and customer details
    const conversationResult = await database.query(
      `SELECT c.*, cu.name, cu.email, cu.phone_number
       FROM conversations c
       JOIN customers cu ON c.customer_id = cu.id
       WHERE c.id = $1`,
      [conversation_id]
    );

    if (conversationResult.rows.length === 0) {
      return res.status(404).json({
        error: {
          message: 'Conversation not found'
        }
      });
    }

    const conversation = conversationResult.rows[0];
    const customer = {
      id: conversation.customer_id,
      name: conversation.name,
      email: conversation.email,
      phone_number: conversation.phone_number
    };

    let sendResult;
    let status = 'delivered';

    try {
      // Send message based on channel
      switch (channel) {
        case 'whatsapp':
          if (!customer.phone_number) {
            throw new Error('Customer has no phone number for WhatsApp');
          }
          sendResult = await TwilioService.sendWhatsAppMessage(customer.phone_number, content);
          break;

        case 'sms':
          if (!customer.phone_number) {
            throw new Error('Customer has no phone number for SMS');
          }
          sendResult = await TwilioService.sendSMS(customer.phone_number, content);
          break;

        case 'email':
          if (!customer.email) {
            throw new Error('Customer has no email address');
          }
          sendResult = await SendGridService.sendEmail({
            to: customer.email,
            subject: 'Message from Support',
            text: content,
            html: content.replace(/\n/g, '<br>')
          });
          break;

        case 'web_chat':
          // For web chat, we just store the message and rely on WebSocket for delivery
          sendResult = { success: true, channel: 'web_chat' };
          break;

        default:
          throw new Error(`Unsupported channel: ${channel}`);
      }
    } catch (sendError) {
      logger.error('Failed to send message:', {
        error: sendError.message,
        channel,
        conversationId: conversation_id
      });
      status = 'failed';
      sendResult = { error: sendError.message };
    }

    // Store message in database
    const messageResult = await database.query(
      `INSERT INTO messages (conversation_id, content, direction, sender_type, status)
       VALUES ($1, $2, 'outbound', 'agent', $3)
       RETURNING *`,
      [conversation_id, content, status]
    );

    // Update conversation last message time
    await database.query(
      'UPDATE conversations SET last_message_at = NOW() WHERE id = $1',
      [conversation_id]
    );

    const response = {
      message: messageResult.rows[0],
      sendResult: sendResult,
      channel: channel
    };

    if (status === 'failed') {
      res.status(207).json({ data: response }); // 207 Multi-Status
    } else {
      res.status(201).json({ data: response });
    }

    logger.info('Message sent and stored', {
      messageId: messageResult.rows[0].id,
      conversationId: conversation_id,
      channel,
      status,
      customerId: customer.id
    });
  } catch (error) {
    logger.error('Error sending message:', error);
    res.status(500).json({
      error: {
        message: 'Failed to send message'
      }
    });
  }
});

// PUT /api/messages/:id/status - Update message status
router.put('/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!['pending', 'delivered', 'failed', 'read'].includes(status)) {
      return res.status(400).json({
        error: {
          message: 'Invalid status. Must be one of: pending, delivered, failed, read'
        }
      });
    }

    const result = await database.query(
      'UPDATE messages SET status = $1 WHERE id = $2 RETURNING *',
      [status, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: {
          message: 'Message not found'
        }
      });
    }

    res.json({ data: result.rows[0] });

    logger.info('Message status updated', {
      messageId: id,
      status
    });
  } catch (error) {
    logger.error('Error updating message status:', error);
    res.status(500).json({
      error: {
        message: 'Failed to update message status'
      }
    });
  }
});

// DELETE /api/messages/:id - Delete message
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const result = await database.query(
      'DELETE FROM messages WHERE id = $1 RETURNING *',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: {
          message: 'Message not found'
        }
      });
    }

    res.status(204).send();

    logger.info('Message deleted', { messageId: id });
  } catch (error) {
    logger.error('Error deleting message:', error);
    res.status(500).json({
      error: {
        message: 'Failed to delete message'
      }
    });
  }
});

// GET /api/messages/conversation/:conversationId - Get messages for a specific conversation
router.get('/conversation/:conversationId', async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { page = 1, limit = 50, before, after } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT m.*, c.channel
      FROM messages m
      JOIN conversations c ON m.conversation_id = c.id
      WHERE m.conversation_id = $1
    `;
    
    const params = [conversationId];
    let paramCount = 1;

    if (before) {
      paramCount++;
      query += ` AND m.timestamp < $${paramCount}`;
      params.push(before);
    }

    if (after) {
      paramCount++;
      query += ` AND m.timestamp > $${paramCount}`;
      params.push(after);
    }

    query += `
      ORDER BY m.timestamp ASC
      LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}
    `;
    
    params.push(limit, offset);

    const result = await database.query(query, params);

    // Get total count
    let countQuery = 'SELECT COUNT(*) FROM messages WHERE conversation_id = $1';
    const countParams = [conversationId];
    let countParamCount = 1;

    if (before) {
      countParamCount++;
      countQuery += ` AND timestamp < $${countParamCount}`;
      countParams.push(before);
    }

    if (after) {
      countParamCount++;
      countQuery += ` AND timestamp > $${countParamCount}`;
      countParams.push(after);
    }

    const countResult = await database.query(countQuery, countParams);
    const totalCount = parseInt(countResult.rows[0].count);

    res.json({
      data: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: totalCount,
        pages: Math.ceil(totalCount / limit)
      }
    });

    logger.info('Conversation messages retrieved', {
      conversationId,
      count: result.rows.length,
      page,
      limit
    });
  } catch (error) {
    logger.error('Error retrieving conversation messages:', error);
    res.status(500).json({
      error: {
        message: 'Failed to retrieve conversation messages'
      }
    });
  }
});

module.exports = router;
