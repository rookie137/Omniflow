const express = require('express');
const crypto = require('crypto');
const logger = require('../config/logger');
const database = require('../config/database');
const JourneyExecutionService = require('../services/journeyExecutionService');

const router = express.Router();

// Middleware to verify Shopify webhook HMAC signature
const verifyShopifyWebhook = (req, res, next) => {
  const hmacHeader = req.get('X-Shopify-Hmac-Sha256');
  const body = req.body;
  const secret = process.env.SHOPIFY_API_SECRET;

  if (!secret) {
    logger.error('SHOPIFY_API_SECRET not configured');
    return res.status(500).json({
      error: {
        message: 'Webhook verification not configured'
      }
    });
  }

  if (!hmacHeader) {
    logger.warn('Missing Shopify HMAC header', {
      headers: req.headers,
      ip: req.ip
    });
    return res.status(401).json({
      error: {
        message: 'Missing HMAC signature'
      }
    });
  }

  try {
    // Get raw body for HMAC verification
    const rawBody = req.rawBody || JSON.stringify(body);
    const calculatedHmac = crypto
      .createHmac('sha256', secret)
      .update(rawBody, 'utf8')
      .digest('base64');

    const providedHmac = hmacHeader;

    // Use timingSafeEqual to prevent timing attacks
    const hmacBuffer = Buffer.from(calculatedHmac, 'base64');
    const providedHmacBuffer = Buffer.from(providedHmac, 'base64');

    if (hmacBuffer.length !== providedHmacBuffer.length) {
      logger.warn('Invalid Shopify HMAC signature - length mismatch', {
        ip: req.ip,
        providedLength: providedHmacBuffer.length,
        calculatedLength: hmacBuffer.length
      });
      return res.status(401).json({
        error: {
          message: 'Invalid signature'
        }
      });
    }

    const isValid = crypto.timingSafeEqual(hmacBuffer, providedHmacBuffer);

    if (!isValid) {
      logger.warn('Invalid Shopify HMAC signature', {
        ip: req.ip,
        provided: providedHmac.substring(0, 10) + '...',
        calculated: calculatedHmac.substring(0, 10) + '...'
      });
      return res.status(401).json({
        error: {
          message: 'Invalid signature'
        }
      });
    }

    logger.info('Shopify webhook verified successfully', {
      ip: req.ip,
      topic: req.get('X-Shopify-Topic')
    });

    next();
  } catch (error) {
    logger.error('Error verifying Shopify webhook:', error);
    return res.status(500).json({
      error: {
        message: 'Webhook verification failed'
      }
    });
  }
};

// Middleware to capture raw body for HMAC verification
const captureRawBody = (req, res, next) => {
  let rawBody = '';
  
  req.on('data', (chunk) => {
    rawBody += chunk;
  });
  
  req.on('end', () => {
    req.rawBody = rawBody;
    try {
      req.body = JSON.parse(rawBody);
    } catch (error) {
      logger.error('Invalid JSON in webhook payload:', error);
      return res.status(400).json({
        error: {
          message: 'Invalid JSON payload'
        }
      });
    }
    next();
  });
};

// Apply raw body capture middleware to webhook routes
router.use('/shopify', captureRawBody);

// POST /api/webhooks/shopify - Handle Shopify webhooks
router.post('/shopify', verifyShopifyWebhook, async (req, res) => {
  try {
    const topic = req.get('X-Shopify-Topic');
    const shopDomain = req.get('X-Shopify-Shop-Domain');
    const webhookId = req.get('X-Shopify-Webhook-Id');
    const payload = req.body;

    logger.info('Shopify webhook received', {
      topic,
      shopDomain,
      webhookId,
      customerId: payload.customer?.id,
      orderId: payload.id
    });

    // Handle different webhook topics
    switch (topic) {
      case 'carts/update':
        await handleCartUpdate(payload);
        break;
      
      case 'orders/create':
        await handleOrderCreate(payload);
        break;
      
      case 'orders/paid':
        await handleOrderPaid(payload);
        break;
      
      case 'customers/create':
        await handleCustomerCreate(payload);
        break;
      
      case 'app/uninstalled':
        await handleAppUninstalled(payload);
        break;
      
      default:
        logger.info('Unhandled webhook topic', { topic });
    }

    // Always respond with 200 OK to acknowledge receipt
    res.status(200).json({
      message: 'Webhook processed successfully'
    });

  } catch (error) {
    logger.error('Error processing Shopify webhook:', error);
    
    // Still return 200 to prevent Shopify from retrying
    // Log the error for investigation
    res.status(200).json({
      message: 'Webhook received but processing failed'
    });
  }
});

// Handle cart update (abandoned cart detection)
async function handleCartUpdate(payload) {
  try {
    const customer = payload.customer;
    if (!customer) {
      logger.debug('Cart update without customer information');
      return;
    }

    // Find or create customer
    const customerRecord = await findOrCreateCustomer({
      shopify_customer_id: customer.id,
      name: `${customer.first_name} ${customer.last_name}`.trim(),
      email: customer.email,
      phone_number: customer.phone
    });

    // Check if cart has items and was updated recently (potential abandonment)
    if (payload.line_items && payload.line_items.length > 0) {
      const cartUpdatedAt = new Date(payload.updated_at);
      const now = new Date();
      const timeDiff = now - cartUpdatedAt;
      
      // If cart was updated more than 5 minutes ago, consider it abandoned
      if (timeDiff > 5 * 60 * 1000) {
        logger.info('Potential abandoned cart detected', {
          customerId: customerRecord.id,
          shopifyCustomerId: customer.id,
          itemCount: payload.line_items.length,
          cartValue: payload.total_price
        });

        // Trigger abandoned cart journey
        await JourneyExecutionService.triggerJourney('abandoned_cart', customerRecord.id, {
          cart_url: payload.abandoned_checkout_url,
          cart_items: payload.line_items,
          cart_value: payload.total_price,
          customer: customerRecord
        });
      }
    }
  } catch (error) {
    logger.error('Error handling cart update:', error);
    throw error;
  }
}

// Handle order creation
async function handleOrderCreate(payload) {
  try {
    const customer = payload.customer;
    if (!customer) {
      logger.debug('Order created without customer information');
      return;
    }

    // Find or create customer
    const customerRecord = await findOrCreateCustomer({
      shopify_customer_id: customer.id,
      name: `${customer.first_name} ${customer.last_name}`.trim(),
      email: customer.email,
      phone_number: customer.phone
    });

    logger.info('Order created', {
      orderId: payload.id,
      customerId: customerRecord.id,
      orderValue: payload.total_price
    });

    // Trigger order confirmation journey
    await JourneyExecutionService.triggerJourney('order_placed', customerRecord.id, {
      order_number: payload.order_number,
      order_id: payload.id,
      order_value: payload.total_price,
      items: payload.line_items,
      customer: customerRecord
    });
  } catch (error) {
    logger.error('Error handling order creation:', error);
    throw error;
  }
}

// Handle order paid
async function handleOrderPaid(payload) {
  try {
    const customer = payload.customer;
    if (!customer) return;

    const customerRecord = await findOrCreateCustomer({
      shopify_customer_id: customer.id,
      name: `${customer.first_name} ${customer.last_name}`.trim(),
      email: customer.email,
      phone_number: customer.phone
    });

    logger.info('Order paid', {
      orderId: payload.id,
      customerId: customerRecord.id,
      orderValue: payload.total_price
    });

    // Trigger order paid journey (shipping notifications, etc.)
    await JourneyExecutionService.triggerJourney('order_paid', customerRecord.id, {
      order_number: payload.order_number,
      order_id: payload.id,
      tracking_url: payload.tracking_url,
      customer: customerRecord
    });
  } catch (error) {
    logger.error('Error handling order paid:', error);
    throw error;
  }
}

// Handle customer creation
async function handleCustomerCreate(payload) {
  try {
    const customerRecord = await findOrCreateCustomer({
      shopify_customer_id: payload.id,
      name: `${payload.first_name} ${payload.last_name}`.trim(),
      email: payload.email,
      phone_number: payload.phone
    });

    logger.info('Customer created', {
      customerId: customerRecord.id,
      shopifyCustomerId: payload.id,
      email: payload.email
    });

    // Trigger welcome series journey
    await JourneyExecutionService.triggerJourney('customer_created', customerRecord.id, {
      customer: customerRecord
    });
  } catch (error) {
    logger.error('Error handling customer creation:', error);
    throw error;
  }
}

// Handle app uninstalled
async function handleAppUninstalled(payload) {
  try {
    logger.info('Shopify app uninstalled', {
      shopDomain: payload.domain
    });
    
    // Here you could clean up data, send notifications, etc.
    // For now, just log the event
  } catch (error) {
    logger.error('Error handling app uninstalled:', error);
    throw error;
  }
}

// Helper function to find or create customer
async function findOrCreateCustomer(customerData) {
  try {
    // First try to find existing customer by Shopify ID
    let result = await database.query(
      'SELECT * FROM customers WHERE shopify_customer_id = $1',
      [customerData.shopify_customer_id]
    );

    if (result.rows.length > 0) {
      // Update existing customer with latest data
      result = await database.query(
        `UPDATE customers 
         SET name = $1, email = $2, phone_number = $3
         WHERE shopify_customer_id = $4
         RETURNING *`,
        [customerData.name, customerData.email, customerData.phone_number, customerData.shopify_customer_id]
      );
      return result.rows[0];
    }

    // Try to find by email if no Shopify ID match
    if (customerData.email) {
      result = await database.query(
        'SELECT * FROM customers WHERE email = $1',
        [customerData.email]
      );

      if (result.rows.length > 0) {
        // Update with Shopify ID
        result = await database.query(
          `UPDATE customers 
           SET shopify_customer_id = $1, name = $2, phone_number = $3
           WHERE email = $4
           RETURNING *`,
          [customerData.shopify_customer_id, customerData.name, customerData.phone_number, customerData.email]
        );
        return result.rows[0];
      }
    }

    // Create new customer
    result = await database.query(
      `INSERT INTO customers (shopify_customer_id, name, email, phone_number)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [customerData.shopify_customer_id, customerData.name, customerData.email, customerData.phone_number]
    );

    logger.info('New customer created', {
      customerId: result.rows[0].id,
      shopifyCustomerId: customerData.shopify_customer_id
    });

    return result.rows[0];
  } catch (error) {
    logger.error('Error finding/creating customer:', error);
    throw error;
  }
}

// POST /api/webhooks/twilio - Handle Twilio webhooks (incoming WhatsApp messages)
router.post('/twilio', async (req, res) => {
  try {
    const { From, To, Body, MessageSid, AccountSid } = req.body;

    logger.info('Twilio webhook received', {
      from: From,
      to: To,
      messageSid: MessageSid,
      bodyLength: Body?.length || 0
    });

    // Verify this is from our Twilio account
    if (AccountSid !== process.env.TWILIO_ACCOUNT_SID) {
      logger.warn('Invalid Twilio AccountSid', { providedSid: AccountSid });
      return res.status(401).json({
        error: {
          message: 'Invalid account SID'
        }
      });
    }

    // Extract phone number (remove whatsapp: prefix)
    const phoneNumber = From.replace('whatsapp:', '');
    
    // Find customer by phone number
    let customer = await database.query(
      'SELECT * FROM customers WHERE phone_number = $1',
      [phoneNumber]
    );

    if (customer.rows.length === 0) {
      // Create new customer if not found
      const result = await database.query(
        `INSERT INTO customers (phone_number, name)
         VALUES ($1, $2)
         RETURNING *`,
        [phoneNumber, `Customer ${phoneNumber}`]
      );
      customer = result;
    }

    const customerId = customer.rows[0].id;

    // Find or create conversation
    let conversation = await database.query(
      'SELECT * FROM conversations WHERE customer_id = $1 AND channel = $2',
      [customerId, 'whatsapp']
    );

    if (conversation.rows.length === 0) {
      const result = await database.query(
        `INSERT INTO conversations (customer_id, channel)
         VALUES ($1, $2)
         RETURNING *`,
        [customerId, 'whatsapp']
      );
      conversation = result;
    }

    const conversationId = conversation.rows[0].id;

    // Store the message
    await database.query(
      `INSERT INTO messages (conversation_id, content, direction, sender_type)
       VALUES ($1, $2, $3, $4)`,
      [conversationId, Body, 'inbound', 'customer']
    );

    // Update conversation last message time
    await database.query(
      'UPDATE conversations SET last_message_at = NOW() WHERE id = $1',
      [conversationId]
    );

    logger.info('WhatsApp message processed', {
      customerId,
      conversationId,
      messageLength: Body?.length || 0
    });

    res.status(200).send('<?xml version="1.0" encoding="UTF-8"?><Response></Response>');
  } catch (error) {
    logger.error('Error processing Twilio webhook:', error);
    res.status(500).send('<?xml version="1.0" encoding="UTF-8"?><Response></Response>');
  }
});

// POST /api/webhooks/sendgrid - Handle SendGrid webhooks (email events)
router.post('/sendgrid', async (req, res) => {
  try {
    const events = req.body;

    if (!Array.isArray(events)) {
      return res.status(400).json({
        error: {
          message: 'Expected array of events'
        }
      });
    }

    for (const event of events) {
      logger.info('SendGrid event received', {
        event: event.event,
        email: event.email,
        timestamp: event.timestamp,
        sg_message_id: event.sg_message_id
      });

      // Here you could update message status in database
      // based on event type (delivered, opened, clicked, etc.)
    }

    res.status(200).json({
      message: 'Events processed successfully'
    });
  } catch (error) {
    logger.error('Error processing SendGrid webhook:', error);
    res.status(500).json({
      error: {
        message: 'Failed to process events'
      }
    });
  }
});

module.exports = router;
