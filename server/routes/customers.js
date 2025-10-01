const express = require('express');
const Joi = require('joi');
const database = require('../config/database');
const logger = require('../config/logger');

const router = express.Router();

// Validation schemas
const customerSchema = Joi.object({
  shopify_customer_id: Joi.number().integer().optional(),
  name: Joi.string().min(1).max(255).required(),
  email: Joi.string().email().optional(),
  phone_number: Joi.string().optional()
});

const updateCustomerSchema = Joi.object({
  name: Joi.string().min(1).max(255).optional(),
  email: Joi.string().email().optional(),
  phone_number: Joi.string().optional()
});

// GET /api/customers - Get all customers with pagination and filtering
router.get('/', async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 20, 
      search,
      has_conversations,
      shopify_only 
    } = req.query;
    
    const offset = (page - 1) * limit;

    let query = `
      SELECT 
        c.*,
        COUNT(DISTINCT conv.id) as conversation_count,
        COUNT(m.id) as message_count,
        MAX(conv.last_message_at) as last_interaction
      FROM customers c
      LEFT JOIN conversations conv ON c.id = conv.customer_id
      LEFT JOIN messages m ON conv.id = m.conversation_id
      WHERE 1=1
    `;
    
    const params = [];
    let paramCount = 0;

    if (search) {
      paramCount++;
      query += ` AND (c.name ILIKE $${paramCount} OR c.email ILIKE $${paramCount} OR c.phone_number ILIKE $${paramCount})`;
      params.push(`%${search}%`);
    }

    if (shopify_only === 'true') {
      query += ` AND c.shopify_customer_id IS NOT NULL`;
    }

    query += ` GROUP BY c.id`;

    if (has_conversations === 'true') {
      query += ` HAVING COUNT(DISTINCT conv.id) > 0`;
    }

    query += `
      ORDER BY COALESCE(MAX(conv.last_message_at), c.created_at) DESC
      LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}
    `;
    
    params.push(limit, offset);

    const result = await database.query(query, params);

    // Get total count for pagination
    let countQuery = `
      SELECT COUNT(DISTINCT c.id)
      FROM customers c
      LEFT JOIN conversations conv ON c.id = conv.customer_id
      WHERE 1=1
    `;
    
    const countParams = [];
    let countParamCount = 0;

    if (search) {
      countParamCount++;
      countQuery += ` AND (c.name ILIKE $${countParamCount} OR c.email ILIKE $${countParamCount} OR c.phone_number ILIKE $${countParamCount})`;
      countParams.push(`%${search}%`);
    }

    if (shopify_only === 'true') {
      countQuery += ` AND c.shopify_customer_id IS NOT NULL`;
    }

    if (has_conversations === 'true') {
      countQuery = `
        SELECT COUNT(*)
        FROM (
          SELECT c.id
          FROM customers c
          LEFT JOIN conversations conv ON c.id = conv.customer_id
          WHERE 1=1
      `;
      
      if (search) {
        countQuery += ` AND (c.name ILIKE $1 OR c.email ILIKE $1 OR c.phone_number ILIKE $1)`;
      }
      
      if (shopify_only === 'true') {
        countQuery += ` AND c.shopify_customer_id IS NOT NULL`;
      }
      
      countQuery += `
          GROUP BY c.id
          HAVING COUNT(DISTINCT conv.id) > 0
        ) as filtered_customers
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

    logger.info('Customers retrieved', { 
      count: result.rows.length, 
      page, 
      limit,
      filters: { search, has_conversations, shopify_only }
    });
  } catch (error) {
    logger.error('Error retrieving customers:', error);
    res.status(500).json({
      error: {
        message: 'Failed to retrieve customers'
      }
    });
  }
});

// GET /api/customers/:id - Get specific customer with conversations
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { include_conversations = 'true' } = req.query;

    // Get customer details
    const customerResult = await database.query(
      `SELECT 
        c.*,
        COUNT(DISTINCT conv.id) as conversation_count,
        COUNT(m.id) as total_messages,
        COUNT(CASE WHEN m.direction = 'inbound' THEN 1 END) as inbound_messages,
        COUNT(CASE WHEN m.direction = 'outbound' THEN 1 END) as outbound_messages,
        MAX(conv.last_message_at) as last_interaction
       FROM customers c
       LEFT JOIN conversations conv ON c.id = conv.customer_id
       LEFT JOIN messages m ON conv.id = m.conversation_id
       WHERE c.id = $1
       GROUP BY c.id`,
      [id]
    );

    if (customerResult.rows.length === 0) {
      return res.status(404).json({
        error: {
          message: 'Customer not found'
        }
      });
    }

    const customer = customerResult.rows[0];

    // Get conversations if requested
    let conversations = [];
    if (include_conversations === 'true') {
      const conversationsResult = await database.query(
        `SELECT 
          conv.*,
          COUNT(m.id) as message_count,
          COUNT(CASE WHEN m.direction = 'inbound' AND m.status != 'read' THEN 1 END) as unread_count,
          MAX(m.timestamp) as last_message_time,
          (SELECT content FROM messages WHERE conversation_id = conv.id ORDER BY timestamp DESC LIMIT 1) as last_message_content
         FROM conversations conv
         LEFT JOIN messages m ON conv.id = m.conversation_id
         WHERE conv.customer_id = $1
         GROUP BY conv.id
         ORDER BY COALESCE(MAX(m.timestamp), conv.created_at) DESC`,
        [id]
      );
      conversations = conversationsResult.rows;
    }

    res.json({ 
      data: {
        ...customer,
        conversations: conversations
      }
    });

    logger.info('Customer retrieved', { 
      customerId: id,
      includeConversations: include_conversations,
      conversationCount: conversations.length
    });
  } catch (error) {
    logger.error('Error retrieving customer:', error);
    res.status(500).json({
      error: {
        message: 'Failed to retrieve customer'
      }
    });
  }
});

// POST /api/customers - Create new customer
router.post('/', async (req, res) => {
  try {
    const { error } = customerSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        error: {
          message: 'Validation failed',
          details: error.details.map(detail => detail.message)
        }
      });
    }

    const { shopify_customer_id, name, email, phone_number } = req.body;

    // Check for existing customer with same email or phone
    if (email || phone_number) {
      let existingQuery = 'SELECT id FROM customers WHERE ';
      const existingParams = [];
      const conditions = [];

      if (email) {
        conditions.push(`email = $${existingParams.length + 1}`);
        existingParams.push(email);
      }

      if (phone_number) {
        conditions.push(`phone_number = $${existingParams.length + 1}`);
        existingParams.push(phone_number);
      }

      existingQuery += conditions.join(' OR ');

      const existingResult = await database.query(existingQuery, existingParams);
      
      if (existingResult.rows.length > 0) {
        return res.status(409).json({
          error: {
            message: 'Customer with this email or phone number already exists',
            existing_customer_id: existingResult.rows[0].id
          }
        });
      }
    }

    // Check for existing Shopify customer ID
    if (shopify_customer_id) {
      const shopifyResult = await database.query(
        'SELECT id FROM customers WHERE shopify_customer_id = $1',
        [shopify_customer_id]
      );

      if (shopifyResult.rows.length > 0) {
        return res.status(409).json({
          error: {
            message: 'Customer with this Shopify ID already exists',
            existing_customer_id: shopifyResult.rows[0].id
          }
        });
      }
    }

    // Create customer
    const result = await database.query(
      `INSERT INTO customers (shopify_customer_id, name, email, phone_number)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [shopify_customer_id, name, email, phone_number]
    );

    res.status(201).json({ data: result.rows[0] });

    logger.info('Customer created', { 
      customerId: result.rows[0].id,
      name,
      email,
      shopifyCustomerId: shopify_customer_id
    });
  } catch (error) {
    logger.error('Error creating customer:', error);
    
    if (error.code === '23505') { // Unique constraint violation
      res.status(409).json({
        error: {
          message: 'Customer with this information already exists'
        }
      });
    } else {
      res.status(500).json({
        error: {
          message: 'Failed to create customer'
        }
      });
    }
  }
});

// PUT /api/customers/:id - Update customer
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { error } = updateCustomerSchema.validate(req.body);
    
    if (error) {
      return res.status(400).json({
        error: {
          message: 'Validation failed',
          details: error.details.map(detail => detail.message)
        }
      });
    }

    const { name, email, phone_number } = req.body;

    // Check if customer exists
    const existingCustomer = await database.query(
      'SELECT * FROM customers WHERE id = $1',
      [id]
    );

    if (existingCustomer.rows.length === 0) {
      return res.status(404).json({
        error: {
          message: 'Customer not found'
        }
      });
    }

    // Check for conflicts with other customers
    if (email || phone_number) {
      let conflictQuery = 'SELECT id FROM customers WHERE id != $1 AND (';
      const conflictParams = [id];
      const conditions = [];

      if (email) {
        conditions.push(`email = $${conflictParams.length + 1}`);
        conflictParams.push(email);
      }

      if (phone_number) {
        conditions.push(`phone_number = $${conflictParams.length + 1}`);
        conflictParams.push(phone_number);
      }

      conflictQuery += conditions.join(' OR ') + ')';

      const conflictResult = await database.query(conflictQuery, conflictParams);
      
      if (conflictResult.rows.length > 0) {
        return res.status(409).json({
          error: {
            message: 'Another customer with this email or phone number already exists'
          }
        });
      }
    }

    // Build update query dynamically
    const updateFields = [];
    const updateParams = [id];
    let paramCount = 1;

    if (name !== undefined) {
      paramCount++;
      updateFields.push(`name = $${paramCount}`);
      updateParams.push(name);
    }

    if (email !== undefined) {
      paramCount++;
      updateFields.push(`email = $${paramCount}`);
      updateParams.push(email);
    }

    if (phone_number !== undefined) {
      paramCount++;
      updateFields.push(`phone_number = $${paramCount}`);
      updateParams.push(phone_number);
    }

    if (updateFields.length === 0) {
      return res.status(400).json({
        error: {
          message: 'No fields to update'
        }
      });
    }

    const updateQuery = `
      UPDATE customers 
      SET ${updateFields.join(', ')}
      WHERE id = $1 
      RETURNING *
    `;

    const result = await database.query(updateQuery, updateParams);

    res.json({ data: result.rows[0] });

    logger.info('Customer updated', { 
      customerId: id,
      updatedFields: Object.keys(req.body)
    });
  } catch (error) {
    logger.error('Error updating customer:', error);
    
    if (error.code === '23505') { // Unique constraint violation
      res.status(409).json({
        error: {
          message: 'Customer with this information already exists'
        }
      });
    } else {
      res.status(500).json({
        error: {
          message: 'Failed to update customer'
        }
      });
    }
  }
});

// DELETE /api/customers/:id - Delete customer and all related data
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const result = await database.query(
      'DELETE FROM customers WHERE id = $1 RETURNING *',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: {
          message: 'Customer not found'
        }
      });
    }

    res.status(204).send();

    logger.info('Customer deleted', { customerId: id });
  } catch (error) {
    logger.error('Error deleting customer:', error);
    res.status(500).json({
      error: {
        message: 'Failed to delete customer'
      }
    });
  }
});

// GET /api/customers/search - Search customers
router.get('/search/query', async (req, res) => {
  try {
    const { q, limit = 10 } = req.query;

    if (!q || q.trim().length < 2) {
      return res.status(400).json({
        error: {
          message: 'Search query must be at least 2 characters long'
        }
      });
    }

    const searchQuery = `
      SELECT 
        c.*,
        COUNT(DISTINCT conv.id) as conversation_count,
        MAX(conv.last_message_at) as last_interaction
      FROM customers c
      LEFT JOIN conversations conv ON c.id = conv.customer_id
      WHERE 
        c.name ILIKE $1 OR 
        c.email ILIKE $1 OR 
        c.phone_number ILIKE $1
      GROUP BY c.id
      ORDER BY 
        CASE 
          WHEN c.name ILIKE $2 THEN 1
          WHEN c.email ILIKE $2 THEN 2
          WHEN c.phone_number ILIKE $2 THEN 3
          ELSE 4
        END,
        COALESCE(MAX(conv.last_message_at), c.created_at) DESC
      LIMIT $3
    `;

    const result = await database.query(searchQuery, [
      `%${q}%`,
      `${q}%`, // For exact prefix matches (higher priority)
      limit
    ]);

    res.json({ data: result.rows });

    logger.info('Customer search performed', {
      query: q,
      results: result.rows.length
    });
  } catch (error) {
    logger.error('Error searching customers:', error);
    res.status(500).json({
      error: {
        message: 'Failed to search customers'
      }
    });
  }
});

// GET /api/customers/stats - Get customer statistics
router.get('/stats/overview', async (req, res) => {
  try {
    const { timeframe = '30d' } = req.query;

    let timeCondition = '';
    switch (timeframe) {
      case '24h':
        timeCondition = "AND c.created_at >= NOW() - INTERVAL '24 hours'";
        break;
      case '7d':
        timeCondition = "AND c.created_at >= NOW() - INTERVAL '7 days'";
        break;
      case '30d':
        timeCondition = "AND c.created_at >= NOW() - INTERVAL '30 days'";
        break;
      case '90d':
        timeCondition = "AND c.created_at >= NOW() - INTERVAL '90 days'";
        break;
      default:
        timeCondition = "AND c.created_at >= NOW() - INTERVAL '30 days'";
    }

    // Get overall stats
    const statsQuery = `
      SELECT 
        COUNT(c.id) as total_customers,
        COUNT(CASE WHEN c.shopify_customer_id IS NOT NULL THEN 1 END) as shopify_customers,
        COUNT(CASE WHEN c.email IS NOT NULL THEN 1 END) as customers_with_email,
        COUNT(CASE WHEN c.phone_number IS NOT NULL THEN 1 END) as customers_with_phone,
        COUNT(DISTINCT conv.customer_id) as customers_with_conversations,
        AVG(customer_stats.conversation_count) as avg_conversations_per_customer,
        AVG(customer_stats.message_count) as avg_messages_per_customer
      FROM customers c
      LEFT JOIN conversations conv ON c.id = conv.customer_id
      LEFT JOIN (
        SELECT 
          c.id,
          COUNT(DISTINCT conv.id) as conversation_count,
          COUNT(m.id) as message_count
        FROM customers c
        LEFT JOIN conversations conv ON c.id = conv.customer_id
        LEFT JOIN messages m ON conv.id = m.conversation_id
        WHERE 1=1 ${timeCondition}
        GROUP BY c.id
      ) customer_stats ON c.id = customer_stats.id
      WHERE 1=1 ${timeCondition}
    `;

    const statsResult = await database.query(statsQuery);

    // Get new customers over time
    const timeSeriesQuery = `
      SELECT 
        DATE_TRUNC('day', c.created_at) as date,
        COUNT(c.id) as new_customers
      FROM customers c
      WHERE c.created_at >= NOW() - INTERVAL '30 days'
      GROUP BY DATE_TRUNC('day', c.created_at)
      ORDER BY date DESC
      LIMIT 30
    `;

    const timeSeriesResult = await database.query(timeSeriesQuery);

    res.json({
      data: {
        overview: statsResult.rows[0],
        new_customers_timeline: timeSeriesResult.rows.reverse(),
        timeframe: timeframe
      }
    });

    logger.info('Customer stats retrieved', { timeframe });
  } catch (error) {
    logger.error('Error retrieving customer stats:', error);
    res.status(500).json({
      error: {
        message: 'Failed to retrieve customer stats'
      }
    });
  }
});

// POST /api/customers/:id/merge - Merge duplicate customers
router.post('/:id/merge', async (req, res) => {
  try {
    const { id } = req.params;
    const { merge_with_customer_id } = req.body;

    if (!merge_with_customer_id) {
      return res.status(400).json({
        error: {
          message: 'merge_with_customer_id is required'
        }
      });
    }

    if (parseInt(id) === parseInt(merge_with_customer_id)) {
      return res.status(400).json({
        error: {
          message: 'Cannot merge customer with itself'
        }
      });
    }

    const client = await database.getClient();

    try {
      await client.query('BEGIN');

      // Verify both customers exist
      const customersResult = await client.query(
        'SELECT * FROM customers WHERE id IN ($1, $2)',
        [id, merge_with_customer_id]
      );

      if (customersResult.rows.length !== 2) {
        await client.query('ROLLBACK');
        return res.status(404).json({
          error: {
            message: 'One or both customers not found'
          }
        });
      }

      const [customer1, customer2] = customersResult.rows;
      const keepCustomer = customer1.id === parseInt(id) ? customer1 : customer2;
      const mergeCustomer = customer1.id === parseInt(id) ? customer2 : customer1;

      // Move all conversations from merge customer to keep customer
      await client.query(
        'UPDATE conversations SET customer_id = $1 WHERE customer_id = $2',
        [keepCustomer.id, mergeCustomer.id]
      );

      // Move all journey executions
      await client.query(
        'UPDATE journey_executions SET customer_id = $1 WHERE customer_id = $2',
        [keepCustomer.id, mergeCustomer.id]
      );

      // Update keep customer with any missing information from merge customer
      const updateFields = [];
      const updateParams = [keepCustomer.id];
      let paramCount = 1;

      if (!keepCustomer.shopify_customer_id && mergeCustomer.shopify_customer_id) {
        paramCount++;
        updateFields.push(`shopify_customer_id = $${paramCount}`);
        updateParams.push(mergeCustomer.shopify_customer_id);
      }

      if (!keepCustomer.email && mergeCustomer.email) {
        paramCount++;
        updateFields.push(`email = $${paramCount}`);
        updateParams.push(mergeCustomer.email);
      }

      if (!keepCustomer.phone_number && mergeCustomer.phone_number) {
        paramCount++;
        updateFields.push(`phone_number = $${paramCount}`);
        updateParams.push(mergeCustomer.phone_number);
      }

      if (updateFields.length > 0) {
        const updateQuery = `
          UPDATE customers 
          SET ${updateFields.join(', ')}
          WHERE id = $1
        `;
        await client.query(updateQuery, updateParams);
      }

      // Delete the merge customer
      await client.query('DELETE FROM customers WHERE id = $1', [mergeCustomer.id]);

      await client.query('COMMIT');

      // Get updated customer data
      const updatedResult = await database.query(
        `SELECT 
          c.*,
          COUNT(DISTINCT conv.id) as conversation_count,
          COUNT(m.id) as message_count
         FROM customers c
         LEFT JOIN conversations conv ON c.id = conv.customer_id
         LEFT JOIN messages m ON conv.id = m.conversation_id
         WHERE c.id = $1
         GROUP BY c.id`,
        [keepCustomer.id]
      );

      res.json({ 
        data: updatedResult.rows[0],
        merged_customer_id: mergeCustomer.id
      });

      logger.info('Customers merged successfully', {
        keepCustomerId: keepCustomer.id,
        mergedCustomerId: mergeCustomer.id
      });
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    logger.error('Error merging customers:', error);
    res.status(500).json({
      error: {
        message: 'Failed to merge customers'
      }
    });
  }
});

module.exports = router;
