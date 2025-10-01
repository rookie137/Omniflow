const express = require('express');
const Joi = require('joi');
const database = require('../config/database');
const logger = require('../config/logger');

const router = express.Router();

// Validation schemas
const journeySchema = Joi.object({
  name: Joi.string().min(1).max(255).required(),
  trigger_event: Joi.string().min(1).max(100).required(),
  is_active: Joi.boolean().default(true)
});

const journeyStepSchema = Joi.object({
  step_order: Joi.number().integer().min(1).required(),
  channel: Joi.string().valid('whatsapp', 'email', 'sms', 'web_chat').required(),
  message_template: Joi.string().min(1).required(),
  delay_seconds: Joi.number().integer().min(0).default(0)
});

const journeyWithStepsSchema = Joi.object({
  name: Joi.string().min(1).max(255).required(),
  trigger_event: Joi.string().min(1).max(100).required(),
  is_active: Joi.boolean().default(true),
  steps: Joi.array().items(journeyStepSchema).min(1).required()
});

// Middleware for validation
const validateJourney = (req, res, next) => {
  const { error } = journeySchema.validate(req.body);
  if (error) {
    return res.status(400).json({
      error: {
        message: 'Validation failed',
        details: error.details.map(detail => detail.message)
      }
    });
  }
  next();
};

const validateJourneyWithSteps = (req, res, next) => {
  const { error } = journeyWithStepsSchema.validate(req.body);
  if (error) {
    return res.status(400).json({
      error: {
        message: 'Validation failed',
        details: error.details.map(detail => detail.message)
      }
    });
  }
  next();
};

// GET /api/journeys - Get all journeys
router.get('/', async (req, res) => {
  try {
    const { page = 1, limit = 10, active_only } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT j.*, 
             COUNT(js.id) as step_count,
             COUNT(je.id) as execution_count
      FROM journeys j
      LEFT JOIN journey_steps js ON j.id = js.journey_id
      LEFT JOIN journey_executions je ON j.id = je.journey_id
    `;
    
    const params = [];
    
    if (active_only === 'true') {
      query += ' WHERE j.is_active = true';
    }
    
    query += `
      GROUP BY j.id
      ORDER BY j.created_at DESC
      LIMIT $${params.length + 1} OFFSET $${params.length + 2}
    `;
    
    params.push(limit, offset);

    const result = await database.query(query, params);

    // Get total count for pagination
    let countQuery = 'SELECT COUNT(*) FROM journeys';
    if (active_only === 'true') {
      countQuery += ' WHERE is_active = true';
    }
    
    const countResult = await database.query(countQuery);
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

    logger.info('Journeys retrieved', { 
      count: result.rows.length, 
      page, 
      limit,
      active_only 
    });
  } catch (error) {
    logger.error('Error retrieving journeys:', error);
    res.status(500).json({
      error: {
        message: 'Failed to retrieve journeys'
      }
    });
  }
});

// GET /api/journeys/:id - Get specific journey with steps
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // Get journey details
    const journeyResult = await database.query(
      'SELECT * FROM journeys WHERE id = $1',
      [id]
    );

    if (journeyResult.rows.length === 0) {
      return res.status(404).json({
        error: {
          message: 'Journey not found'
        }
      });
    }

    // Get journey steps
    const stepsResult = await database.query(
      'SELECT * FROM journey_steps WHERE journey_id = $1 ORDER BY step_order',
      [id]
    );

    const journey = {
      ...journeyResult.rows[0],
      steps: stepsResult.rows
    };

    res.json({ data: journey });

    logger.info('Journey retrieved', { journeyId: id });
  } catch (error) {
    logger.error('Error retrieving journey:', error);
    res.status(500).json({
      error: {
        message: 'Failed to retrieve journey'
      }
    });
  }
});

// POST /api/journeys - Create new journey with steps
router.post('/', validateJourneyWithSteps, async (req, res) => {
  const client = await database.getClient();
  
  try {
    await client.query('BEGIN');

    const { name, trigger_event, is_active = true, steps } = req.body;

    // Check if trigger_event already exists
    const existingJourney = await client.query(
      'SELECT id FROM journeys WHERE trigger_event = $1',
      [trigger_event]
    );

    if (existingJourney.rows.length > 0) {
      await client.query('ROLLBACK');
      return res.status(409).json({
        error: {
          message: 'A journey with this trigger event already exists'
        }
      });
    }

    // Create journey
    const journeyResult = await client.query(
      `INSERT INTO journeys (name, trigger_event, is_active) 
       VALUES ($1, $2, $3) 
       RETURNING *`,
      [name, trigger_event, is_active]
    );

    const journey = journeyResult.rows[0];

    // Create journey steps
    const createdSteps = [];
    for (const step of steps) {
      const stepResult = await client.query(
        `INSERT INTO journey_steps (journey_id, step_order, channel, message_template, delay_seconds)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
        [journey.id, step.step_order, step.channel, step.message_template, step.delay_seconds]
      );
      createdSteps.push(stepResult.rows[0]);
    }

    await client.query('COMMIT');

    const response = {
      ...journey,
      steps: createdSteps
    };

    res.status(201).json({ data: response });

    logger.info('Journey created', { 
      journeyId: journey.id, 
      name, 
      trigger_event,
      stepCount: steps.length 
    });
  } catch (error) {
    await client.query('ROLLBACK');
    logger.error('Error creating journey:', error);
    
    if (error.code === '23505') { // Unique constraint violation
      res.status(409).json({
        error: {
          message: 'A journey with this trigger event already exists'
        }
      });
    } else {
      res.status(500).json({
        error: {
          message: 'Failed to create journey'
        }
      });
    }
  } finally {
    client.release();
  }
});

// PUT /api/journeys/:id - Update journey
router.put('/:id', validateJourney, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, trigger_event, is_active } = req.body;

    // Check if journey exists
    const existingJourney = await database.query(
      'SELECT * FROM journeys WHERE id = $1',
      [id]
    );

    if (existingJourney.rows.length === 0) {
      return res.status(404).json({
        error: {
          message: 'Journey not found'
        }
      });
    }

    // Check if trigger_event conflicts with another journey
    const conflictingJourney = await database.query(
      'SELECT id FROM journeys WHERE trigger_event = $1 AND id != $2',
      [trigger_event, id]
    );

    if (conflictingJourney.rows.length > 0) {
      return res.status(409).json({
        error: {
          message: 'A journey with this trigger event already exists'
        }
      });
    }

    // Update journey
    const result = await database.query(
      `UPDATE journeys 
       SET name = $1, trigger_event = $2, is_active = $3, updated_at = NOW()
       WHERE id = $4 
       RETURNING *`,
      [name, trigger_event, is_active, id]
    );

    res.json({ data: result.rows[0] });

    logger.info('Journey updated', { 
      journeyId: id, 
      name, 
      trigger_event, 
      is_active 
    });
  } catch (error) {
    logger.error('Error updating journey:', error);
    
    if (error.code === '23505') { // Unique constraint violation
      res.status(409).json({
        error: {
          message: 'A journey with this trigger event already exists'
        }
      });
    } else {
      res.status(500).json({
        error: {
          message: 'Failed to update journey'
        }
      });
    }
  }
});

// DELETE /api/journeys/:id - Delete journey
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const result = await database.query(
      'DELETE FROM journeys WHERE id = $1 RETURNING *',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: {
          message: 'Journey not found'
        }
      });
    }

    res.status(204).send();

    logger.info('Journey deleted', { journeyId: id });
  } catch (error) {
    logger.error('Error deleting journey:', error);
    res.status(500).json({
      error: {
        message: 'Failed to delete journey'
      }
    });
  }
});

// POST /api/journeys/:id/toggle - Toggle journey active status
router.post('/:id/toggle', async (req, res) => {
  try {
    const { id } = req.params;

    const result = await database.query(
      `UPDATE journeys 
       SET is_active = NOT is_active, updated_at = NOW()
       WHERE id = $1 
       RETURNING *`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: {
          message: 'Journey not found'
        }
      });
    }

    res.json({ data: result.rows[0] });

    logger.info('Journey status toggled', { 
      journeyId: id, 
      is_active: result.rows[0].is_active 
    });
  } catch (error) {
    logger.error('Error toggling journey status:', error);
    res.status(500).json({
      error: {
        message: 'Failed to toggle journey status'
      }
    });
  }
});

// GET /api/journeys/:id/executions - Get journey executions
router.get('/:id/executions', async (req, res) => {
  try {
    const { id } = req.params;
    const { page = 1, limit = 10, status } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT je.*, c.name as customer_name, c.email as customer_email
      FROM journey_executions je
      JOIN customers c ON je.customer_id = c.id
      WHERE je.journey_id = $1
    `;
    
    const params = [id];
    
    if (status) {
      query += ` AND je.status = $${params.length + 1}`;
      params.push(status);
    }
    
    query += `
      ORDER BY je.started_at DESC
      LIMIT $${params.length + 1} OFFSET $${params.length + 2}
    `;
    
    params.push(limit, offset);

    const result = await database.query(query, params);

    // Get total count
    let countQuery = 'SELECT COUNT(*) FROM journey_executions WHERE journey_id = $1';
    const countParams = [id];
    
    if (status) {
      countQuery += ' AND status = $2';
      countParams.push(status);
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

    logger.info('Journey executions retrieved', { 
      journeyId: id, 
      count: result.rows.length 
    });
  } catch (error) {
    logger.error('Error retrieving journey executions:', error);
    res.status(500).json({
      error: {
        message: 'Failed to retrieve journey executions'
      }
    });
  }
});

module.exports = router;
