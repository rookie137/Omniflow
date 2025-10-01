const express = require('express');
const Joi = require('joi');
const database = require('../config/database');
const logger = require('../config/logger');

const router = express.Router();

// Validation schemas
const conversationSchema = Joi.object({
  customer_id: Joi.number().integer().required(),
  channel: Joi.string().valid('whatsapp', 'email', 'sms', 'web_chat').required()
});

// GET /api/conversations - Get all conversations with pagination and filtering
router.get('/', async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 20, 
      channel, 
      customer_id,
      has_unread,
      search 
    } = req.query;
    
    const offset = (page - 1) * limit;

    let query = `
      SELECT 
        c.*,
        cu.name as customer_name,
        cu.email as customer_email,
        cu.phone_number as customer_phone,
        COUNT(m.id) as message_count,
        COUNT(CASE WHEN m.direction = 'inbound' AND m.status != 'read' THEN 1 END) as unread_count,
        MAX(m.timestamp) as last_message_time,
        (SELECT content FROM messages WHERE conversation_id = c.id ORDER BY timestamp DESC LIMIT 1) as last_message_content,
        (SELECT direction FROM messages WHERE conversation_id = c.id ORDER BY timestamp DESC LIMIT 1) as last_message_direction
      FROM conversations c
      JOIN customers cu ON c.customer_id = cu.id
      LEFT JOIN messages m ON c.id = m.conversation_id
      WHERE 1=1
    `;
    
    const params = [];
    let paramCount = 0;

    if (channel) {
      paramCount++;
      query += ` AND c.channel = $${paramCount}`;
      params.push(channel);
    }

    if (customer_id) {
      paramCount++;
      query += ` AND c.customer_id = $${paramCount}`;
      params.push(customer_id);
    }

    if (search) {
      paramCount++;
      query += ` AND (cu.name ILIKE $${paramCount} OR cu.email ILIKE $${paramCount})`;
      params.push(`%${search}%`);
    }

    query += `
      GROUP BY c.id, cu.id
    `;

    if (has_unread === 'true') {
      query += ` HAVING COUNT(CASE WHEN m.direction = 'inbound' AND m.status != 'read' THEN 1 END) > 0`;
    }

    query += `
      ORDER BY COALESCE(MAX(m.timestamp), c.created_at) DESC
      LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}
    `;
    
    params.push(limit, offset);

    const result = await database.query(query, params);

    // Get total count for pagination
    let countQuery = `
      SELECT COUNT(DISTINCT c.id)
      FROM conversations c
      JOIN customers cu ON c.customer_id = cu.id
      LEFT JOIN messages m ON c.id = m.conversation_id
      WHERE 1=1
    `;
    
    const countParams = [];
    let countParamCount = 0;

    if (channel) {
      countParamCount++;
      countQuery += ` AND c.channel = $${countParamCount}`;
      countParams.push(channel);
    }

    if (customer_id) {
      countParamCount++;
      countQuery += ` AND c.customer_id = $${countParamCount}`;
      countParams.push(customer_id);
    }

    if (search) {
      countParamCount++;
      countQuery += ` AND (cu.name ILIKE $${countParamCount} OR cu.email ILIKE $${countParamCount})`;
      countParams.push(`%${search}%`);
    }

    if (has_unread === 'true') {
      countQuery = `
        SELECT COUNT(*)
        FROM (
          SELECT c.id
          FROM conversations c
          JOIN customers cu ON c.customer_id = cu.id
          LEFT JOIN messages m ON c.id = m.conversation_id
          WHERE 1=1
      `;
      
      if (channel) {
        countQuery += ` AND c.channel = $1`;
      }
      if (customer_id) {
        countQuery += ` AND c.customer_id = $${countParams.length > 0 ? 2 : 1}`;
      }
      if (search) {
        countQuery += ` AND (cu.name ILIKE $${countParams.length + 1} OR cu.email ILIKE $${countParams.length + 1})`;
      }
      
      countQuery += `
          GROUP BY c.id
          HAVING COUNT(CASE WHEN m.direction = 'inbound' AND m.status != 'read' THEN 1 END) > 0
        ) as filtered_conversations
      `;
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

    logger.info('Conversations retrieved', { 
      count: result.rows.length, 
      page, 
      limit,
      filters: { channel, customer_id, has_unread, search }
    });
  } catch (error) {
    logger.error('Error retrieving conversations:', error);
    res.status(500).json({
      error: {
        message: 'Failed to retrieve conversations'
      }
    });
  }
});

// GET /api/conversations/:id - Get specific conversation with recent messages
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { include_messages = 'true', message_limit = 50 } = req.query;

    // Get conversation details
    const conversationResult = await database.query(
      `SELECT 
        c.*,
        cu.name as customer_name,
        cu.email as customer_email,
        cu.phone_number as customer_phone,
        cu.shopify_customer_id,
        COUNT(m.id) as message_count,
        COUNT(CASE WHEN m.direction = 'inbound' AND m.status != 'read' THEN 1 END) as unread_count
       FROM conversations c
       JOIN customers cu ON c.customer_id = cu.id
       LEFT JOIN messages m ON c.id = m.conversation_id
       WHERE c.id = $1
       GROUP BY c.id, cu.id`,
      [id]
    );

    if (conversationResult.rows.length === 0) {
      return res.status(404).json({
        error: {
          message: 'Conversation not found'
        }
      });
    }

    const conversation = conversationResult.rows[0];

    // Get recent messages if requested
    let messages = [];
    if (include_messages === 'true') {
      const messagesResult = await database.query(
        `SELECT * FROM messages 
         WHERE conversation_id = $1 
         ORDER BY timestamp DESC 
         LIMIT $2`,
        [id, message_limit]
      );
      messages = messagesResult.rows.reverse(); // Reverse to get chronological order
    }

    res.json({ 
      data: {
        ...conversation,
        messages: messages
      }
    });

    logger.info('Conversation retrieved', { 
      conversationId: id,
      includeMessages: include_messages,
      messageCount: messages.length
    });
  } catch (error) {
    logger.error('Error retrieving conversation:', error);
    res.status(500).json({
      error: {
        message: 'Failed to retrieve conversation'
      }
    });
  }
});

// POST /api/conversations - Create new conversation
router.post('/', async (req, res) => {
  try {
    const { error } = conversationSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        error: {
          message: 'Validation failed',
          details: error.details.map(detail => detail.message)
        }
      });
    }

    const { customer_id, channel } = req.body;

    // Verify customer exists
    const customerResult = await database.query(
      'SELECT * FROM customers WHERE id = $1',
      [customer_id]
    );

    if (customerResult.rows.length === 0) {
      return res.status(404).json({
        error: {
          message: 'Customer not found'
        }
      });
    }

    // Check if conversation already exists for this customer and channel
    const existingConversation = await database.query(
      'SELECT * FROM conversations WHERE customer_id = $1 AND channel = $2',
      [customer_id, channel]
    );

    if (existingConversation.rows.length > 0) {
      return res.status(409).json({
        error: {
          message: 'Conversation already exists for this customer and channel',
          existing_conversation_id: existingConversation.rows[0].id
        }
      });
    }

    // Create conversation
    const result = await database.query(
      `INSERT INTO conversations (customer_id, channel)
       VALUES ($1, $2)
       RETURNING *`,
      [customer_id, channel]
    );

    res.status(201).json({ data: result.rows[0] });

    logger.info('Conversation created', { 
      conversationId: result.rows[0].id,
      customerId: customer_id,
      channel
    });
  } catch (error) {
    logger.error('Error creating conversation:', error);
    res.status(500).json({
      error: {
        message: 'Failed to create conversation'
      }
    });
  }
});

// PUT /api/conversations/:id/mark-read - Mark all messages in conversation as read
router.put('/:id/mark-read', async (req, res) => {
  try {
    const { id } = req.params;

    // Verify conversation exists
    const conversationResult = await database.query(
      'SELECT * FROM conversations WHERE id = $1',
      [id]
    );

    if (conversationResult.rows.length === 0) {
      return res.status(404).json({
        error: {
          message: 'Conversation not found'
        }
      });
    }

    // Mark all inbound messages as read
    const result = await database.query(
      `UPDATE messages 
       SET status = 'read' 
       WHERE conversation_id = $1 AND direction = 'inbound' AND status != 'read'
       RETURNING id`,
      [id]
    );

    res.json({ 
      data: {
        conversation_id: parseInt(id),
        messages_marked_read: result.rows.length
      }
    });

    logger.info('Conversation messages marked as read', {
      conversationId: id,
      messagesMarked: result.rows.length
    });
  } catch (error) {
    logger.error('Error marking conversation as read:', error);
    res.status(500).json({
      error: {
        message: 'Failed to mark conversation as read'
      }
    });
  }
});

// DELETE /api/conversations/:id - Delete conversation and all messages
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const result = await database.query(
      'DELETE FROM conversations WHERE id = $1 RETURNING *',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: {
          message: 'Conversation not found'
        }
      });
    }

    res.status(204).send();

    logger.info('Conversation deleted', { conversationId: id });
  } catch (error) {
    logger.error('Error deleting conversation:', error);
    res.status(500).json({
      error: {
        message: 'Failed to delete conversation'
      }
    });
  }
});

// GET /api/conversations/customer/:customerId - Get all conversations for a customer
router.get('/customer/:customerId', async (req, res) => {
  try {
    const { customerId } = req.params;
    const { include_messages = 'false' } = req.query;

    let query = `
      SELECT 
        c.*,
        COUNT(m.id) as message_count,
        COUNT(CASE WHEN m.direction = 'inbound' AND m.status != 'read' THEN 1 END) as unread_count,
        MAX(m.timestamp) as last_message_time
      FROM conversations c
      LEFT JOIN messages m ON c.id = m.conversation_id
      WHERE c.customer_id = $1
      GROUP BY c.id
      ORDER BY COALESCE(MAX(m.timestamp), c.created_at) DESC
    `;

    const result = await database.query(query, [customerId]);

    let conversations = result.rows;

    // Include recent messages if requested
    if (include_messages === 'true') {
      for (let conversation of conversations) {
        const messagesResult = await database.query(
          `SELECT * FROM messages 
           WHERE conversation_id = $1 
           ORDER BY timestamp DESC 
           LIMIT 10`,
          [conversation.id]
        );
        conversation.recent_messages = messagesResult.rows.reverse();
      }
    }

    res.json({ data: conversations });

    logger.info('Customer conversations retrieved', {
      customerId,
      count: conversations.length,
      includeMessages: include_messages
    });
  } catch (error) {
    logger.error('Error retrieving customer conversations:', error);
    res.status(500).json({
      error: {
        message: 'Failed to retrieve customer conversations'
      }
    });
  }
});

// GET /api/conversations/stats - Get conversation statistics
router.get('/stats/overview', async (req, res) => {
  try {
    const { timeframe = '24h' } = req.query;

    let timeCondition = '';
    switch (timeframe) {
      case '1h':
        timeCondition = "AND c.created_at >= NOW() - INTERVAL '1 hour'";
        break;
      case '24h':
        timeCondition = "AND c.created_at >= NOW() - INTERVAL '24 hours'";
        break;
      case '7d':
        timeCondition = "AND c.created_at >= NOW() - INTERVAL '7 days'";
        break;
      case '30d':
        timeCondition = "AND c.created_at >= NOW() - INTERVAL '30 days'";
        break;
      default:
        timeCondition = "AND c.created_at >= NOW() - INTERVAL '24 hours'";
    }

    // Get overall stats
    const statsQuery = `
      SELECT 
        COUNT(DISTINCT c.id) as total_conversations,
        COUNT(DISTINCT c.customer_id) as unique_customers,
        COUNT(m.id) as total_messages,
        COUNT(CASE WHEN m.direction = 'inbound' THEN 1 END) as inbound_messages,
        COUNT(CASE WHEN m.direction = 'outbound' THEN 1 END) as outbound_messages,
        COUNT(CASE WHEN m.direction = 'inbound' AND m.status != 'read' THEN 1 END) as unread_messages
      FROM conversations c
      LEFT JOIN messages m ON c.id = m.conversation_id
      WHERE 1=1 ${timeCondition}
    `;

    const statsResult = await database.query(statsQuery);

    // Get channel breakdown
    const channelQuery = `
      SELECT 
        c.channel,
        COUNT(c.id) as conversation_count,
        COUNT(m.id) as message_count
      FROM conversations c
      LEFT JOIN messages m ON c.id = m.conversation_id
      WHERE 1=1 ${timeCondition}
      GROUP BY c.channel
      ORDER BY conversation_count DESC
    `;

    const channelResult = await database.query(channelQuery);

    res.json({
      data: {
        overview: statsResult.rows[0],
        by_channel: channelResult.rows,
        timeframe: timeframe
      }
    });

    logger.info('Conversation stats retrieved', { timeframe });
  } catch (error) {
    logger.error('Error retrieving conversation stats:', error);
    res.status(500).json({
      error: {
        message: 'Failed to retrieve conversation stats'
      }
    });
  }
});

module.exports = router;
