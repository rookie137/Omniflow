# Omni-Flow API Testing Guide

This document provides comprehensive testing instructions for all Omni-Flow API endpoints using cURL commands and example Postman collections.

## 🚀 Getting Started

### Prerequisites
- Omni-Flow server running on `http://localhost:3001`
- PostgreSQL database with sample data
- Valid API keys configured in `.env` file

### Base URL
```
http://localhost:3001/api
```

## 🏥 Health Check

### Check System Health
```bash
curl -X GET http://localhost:3001/health \
  -H "Accept: application/json"
```

**Expected Response:**
```json
{
  "status": "healthy",
  "timestamp": "2024-01-15T10:30:00.000Z",
  "uptime": 3600,
  "environment": "development"
}
```

## 👥 Customer API

### 1. List All Customers
```bash
curl -X GET "http://localhost:3001/api/customers?page=1&limit=10" \
  -H "Accept: application/json"
```

### 2. Search Customers
```bash
curl -X GET "http://localhost:3001/api/customers?search=john&has_conversations=true" \
  -H "Accept: application/json"
```

### 3. Get Customer Details
```bash
curl -X GET http://localhost:3001/api/customers/1 \
  -H "Accept: application/json"
```

### 4. Create New Customer
```bash
curl -X POST http://localhost:3001/api/customers \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John Doe",
    "email": "john.doe@example.com",
    "phone_number": "+1234567890",
    "shopify_customer_id": 12345
  }'
```

### 5. Update Customer
```bash
curl -X PUT http://localhost:3001/api/customers/1 \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John Smith",
    "email": "john.smith@example.com"
  }'
```

### 6. Delete Customer
```bash
curl -X DELETE http://localhost:3001/api/customers/1 \
  -H "Accept: application/json"
```

### 7. Customer Search Query
```bash
curl -X GET "http://localhost:3001/api/customers/search/query?q=john&limit=5" \
  -H "Accept: application/json"
```

### 8. Customer Statistics
```bash
curl -X GET "http://localhost:3001/api/customers/stats/overview?timeframe=30d" \
  -H "Accept: application/json"
```

## 💬 Conversation API

### 1. List Conversations
```bash
curl -X GET "http://localhost:3001/api/conversations?page=1&limit=20" \
  -H "Accept: application/json"
```

### 2. Filter Conversations by Channel
```bash
curl -X GET "http://localhost:3001/api/conversations?channel=whatsapp&has_unread=true" \
  -H "Accept: application/json"
```

### 3. Get Conversation with Messages
```bash
curl -X GET http://localhost:3001/api/conversations/1 \
  -H "Accept: application/json"
```

### 4. Create New Conversation
```bash
curl -X POST http://localhost:3001/api/conversations \
  -H "Content-Type: application/json" \
  -d '{
    "customer_id": 1,
    "channel": "whatsapp"
  }'
```

### 5. Mark Conversation as Read
```bash
curl -X PUT http://localhost:3001/api/conversations/1/mark-read \
  -H "Accept: application/json"
```

### 6. Get Customer Conversations
```bash
curl -X GET http://localhost:3001/api/conversations/customer/1 \
  -H "Accept: application/json"
```

### 7. Conversation Statistics
```bash
curl -X GET "http://localhost:3001/api/conversations/stats/overview?timeframe=24h" \
  -H "Accept: application/json"
```

## 📨 Message API

### 1. List Messages
```bash
curl -X GET "http://localhost:3001/api/messages?conversation_id=1&page=1&limit=50" \
  -H "Accept: application/json"
```

### 2. Get Specific Message
```bash
curl -X GET http://localhost:3001/api/messages/1 \
  -H "Accept: application/json"
```

### 3. Send Message via WhatsApp
```bash
curl -X POST http://localhost:3001/api/messages/send \
  -H "Content-Type: application/json" \
  -d '{
    "conversation_id": 1,
    "content": "Hello! How can I help you today?",
    "channel": "whatsapp"
  }'
```

### 4. Send Message via Email
```bash
curl -X POST http://localhost:3001/api/messages/send \
  -H "Content-Type: application/json" \
  -d '{
    "conversation_id": 1,
    "content": "Thank you for contacting us. We will get back to you shortly.",
    "channel": "email"
  }'
```

### 5. Send Message via SMS
```bash
curl -X POST http://localhost:3001/api/messages/send \
  -H "Content-Type: application/json" \
  -d '{
    "conversation_id": 1,
    "content": "Your order has been confirmed. Order #12345",
    "channel": "sms"
  }'
```

### 6. Create Message (Store Only)
```bash
curl -X POST http://localhost:3001/api/messages \
  -H "Content-Type: application/json" \
  -d '{
    "conversation_id": 1,
    "content": "Customer inquiry received",
    "direction": "inbound",
    "sender_type": "customer"
  }'
```

### 7. Update Message Status
```bash
curl -X PUT http://localhost:3001/api/messages/1/status \
  -H "Content-Type: application/json" \
  -d '{
    "status": "read"
  }'
```

### 8. Get Conversation Messages
```bash
curl -X GET "http://localhost:3001/api/messages/conversation/1?page=1&limit=50" \
  -H "Accept: application/json"
```

## 🛤️ Journey API

### 1. List All Journeys
```bash
curl -X GET "http://localhost:3001/api/journeys?page=1&limit=10" \
  -H "Accept: application/json"
```

### 2. Get Active Journeys Only
```bash
curl -X GET "http://localhost:3001/api/journeys?active_only=true" \
  -H "Accept: application/json"
```

### 3. Get Journey Details
```bash
curl -X GET http://localhost:3001/api/journeys/1 \
  -H "Accept: application/json"
```

### 4. Create New Journey
```bash
curl -X POST http://localhost:3001/api/journeys \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Abandoned Cart Recovery",
    "trigger_event": "abandoned_cart",
    "is_active": true,
    "steps": [
      {
        "step_order": 1,
        "channel": "whatsapp",
        "message_template": "Hi {name}! You left something great in your cart. Complete your order: {cart_url}",
        "delay_seconds": 3600
      },
      {
        "step_order": 2,
        "channel": "email",
        "message_template": "Don'\''t miss out! Get 10% off with code SAVE10. Cart: {cart_url}",
        "delay_seconds": 86400
      }
    ]
  }'
```

### 5. Update Journey
```bash
curl -X PUT http://localhost:3001/api/journeys/1 \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Updated Abandoned Cart Recovery",
    "trigger_event": "abandoned_cart",
    "is_active": false
  }'
```

### 6. Toggle Journey Status
```bash
curl -X POST http://localhost:3001/api/journeys/1/toggle \
  -H "Accept: application/json"
```

### 7. Delete Journey
```bash
curl -X DELETE http://localhost:3001/api/journeys/1 \
  -H "Accept: application/json"
```

### 8. Get Journey Executions
```bash
curl -X GET "http://localhost:3001/api/journeys/1/executions?page=1&limit=10" \
  -H "Accept: application/json"
```

## 🔗 Webhook API

### 1. Shopify Webhook - Customer Created

First, generate the HMAC signature:
```bash
# Set your webhook secret
WEBHOOK_SECRET="your_shopify_webhook_secret"

# Create payload
PAYLOAD='{
  "id": 12345,
  "first_name": "Jane",
  "last_name": "Doe",
  "email": "jane.doe@example.com",
  "phone": "+1234567890",
  "created_at": "2024-01-15T10:30:00Z"
}'

# Generate HMAC signature
SIGNATURE=$(echo -n "$PAYLOAD" | openssl dgst -sha256 -hmac "$WEBHOOK_SECRET" -binary | base64)

# Send webhook
curl -X POST http://localhost:3001/api/webhooks/shopify \
  -H "Content-Type: application/json" \
  -H "X-Shopify-Hmac-Sha256: $SIGNATURE" \
  -H "X-Shopify-Topic: customers/create" \
  -H "X-Shopify-Shop-Domain: test-shop.myshopify.com" \
  -d "$PAYLOAD"
```

### 2. Shopify Webhook - Abandoned Cart
```bash
WEBHOOK_SECRET="your_shopify_webhook_secret"

PAYLOAD='{
  "id": 67890,
  "customer": {
    "id": 12345,
    "first_name": "Jane",
    "last_name": "Doe",
    "email": "jane.doe@example.com",
    "phone": "+1234567890"
  },
  "line_items": [
    {
      "id": 1,
      "title": "Amazing Product",
      "price": "29.99",
      "quantity": 1
    }
  ],
  "total_price": "29.99",
  "abandoned_checkout_url": "https://test-shop.myshopify.com/cart/c/abc123",
  "updated_at": "2024-01-15T10:30:00Z"
}'

SIGNATURE=$(echo -n "$PAYLOAD" | openssl dgst -sha256 -hmac "$WEBHOOK_SECRET" -binary | base64)

curl -X POST http://localhost:3001/api/webhooks/shopify \
  -H "Content-Type: application/json" \
  -H "X-Shopify-Hmac-Sha256: $SIGNATURE" \
  -H "X-Shopify-Topic: carts/update" \
  -H "X-Shopify-Shop-Domain: test-shop.myshopify.com" \
  -d "$PAYLOAD"
```

### 3. Shopify Webhook - Order Created
```bash
WEBHOOK_SECRET="your_shopify_webhook_secret"

PAYLOAD='{
  "id": 98765,
  "order_number": "ORD-001",
  "customer": {
    "id": 12345,
    "first_name": "Jane",
    "last_name": "Doe",
    "email": "jane.doe@example.com",
    "phone": "+1234567890"
  },
  "line_items": [
    {
      "id": 1,
      "title": "Amazing Product",
      "price": "29.99",
      "quantity": 1
    }
  ],
  "total_price": "29.99",
  "created_at": "2024-01-15T10:30:00Z"
}'

SIGNATURE=$(echo -n "$PAYLOAD" | openssl dgst -sha256 -hmac "$WEBHOOK_SECRET" -binary | base64)

curl -X POST http://localhost:3001/api/webhooks/shopify \
  -H "Content-Type: application/json" \
  -H "X-Shopify-Hmac-Sha256: $SIGNATURE" \
  -H "X-Shopify-Topic: orders/create" \
  -H "X-Shopify-Shop-Domain: test-shop.myshopify.com" \
  -d "$PAYLOAD"
```

### 4. Twilio Webhook - Incoming WhatsApp Message
```bash
curl -X POST http://localhost:3001/api/webhooks/twilio \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "From=whatsapp%3A%2B1234567890" \
  -d "To=whatsapp%3A%2B0987654321" \
  -d "Body=Hello%2C%20I%20need%20help%20with%20my%20order" \
  -d "MessageSid=SM1234567890abcdef" \
  -d "AccountSid=your_twilio_account_sid"
```

### 5. SendGrid Webhook - Email Events
```bash
curl -X POST http://localhost:3001/api/webhooks/sendgrid \
  -H "Content-Type: application/json" \
  -d '[
    {
      "event": "delivered",
      "email": "jane.doe@example.com",
      "timestamp": 1642248600,
      "sg_message_id": "abc123def456"
    },
    {
      "event": "opened",
      "email": "jane.doe@example.com",
      "timestamp": 1642248660,
      "sg_message_id": "abc123def456"
    }
  ]'
```

## 🧪 End-to-End Testing Scenarios

### Scenario 1: Complete Customer Journey

1. **Create Customer**:
```bash
curl -X POST http://localhost:3001/api/customers \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Customer",
    "email": "test@example.com",
    "phone_number": "+1234567890",
    "shopify_customer_id": 99999
  }'
```

2. **Create Journey**:
```bash
curl -X POST http://localhost:3001/api/journeys \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Welcome Series",
    "trigger_event": "customer_created",
    "is_active": true,
    "steps": [
      {
        "step_order": 1,
        "channel": "email",
        "message_template": "Welcome {name}! Thanks for joining us.",
        "delay_seconds": 0
      }
    ]
  }'
```

3. **Trigger Journey via Webhook**:
```bash
WEBHOOK_SECRET="your_shopify_webhook_secret"
PAYLOAD='{"id":99999,"first_name":"Test","last_name":"Customer","email":"test@example.com","phone":"+1234567890"}'
SIGNATURE=$(echo -n "$PAYLOAD" | openssl dgst -sha256 -hmac "$WEBHOOK_SECRET" -binary | base64)

curl -X POST http://localhost:3001/api/webhooks/shopify \
  -H "Content-Type: application/json" \
  -H "X-Shopify-Hmac-Sha256: $SIGNATURE" \
  -H "X-Shopify-Topic: customers/create" \
  -d "$PAYLOAD"
```

4. **Verify Journey Execution**:
```bash
curl -X GET "http://localhost:3001/api/journeys/1/executions" \
  -H "Accept: application/json"
```

### Scenario 2: Conversation Flow

1. **Create Conversation**:
```bash
curl -X POST http://localhost:3001/api/conversations \
  -H "Content-Type: application/json" \
  -d '{
    "customer_id": 1,
    "channel": "whatsapp"
  }'
```

2. **Send Customer Message**:
```bash
curl -X POST http://localhost:3001/api/messages \
  -H "Content-Type: application/json" \
  -d '{
    "conversation_id": 1,
    "content": "Hi, I need help with my order",
    "direction": "inbound",
    "sender_type": "customer"
  }'
```

3. **Send Agent Reply**:
```bash
curl -X POST http://localhost:3001/api/messages/send \
  -H "Content-Type: application/json" \
  -d '{
    "conversation_id": 1,
    "content": "Hello! I'\''d be happy to help you with your order. Can you provide your order number?",
    "channel": "whatsapp"
  }'
```

4. **Mark as Read**:
```bash
curl -X PUT http://localhost:3001/api/conversations/1/mark-read \
  -H "Accept: application/json"
```

## 📊 Postman Collection

### Import Collection
Create a new Postman collection with the following structure:

```json
{
  "info": {
    "name": "Omni-Flow API",
    "description": "Complete API collection for Omni-Flow platform",
    "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
  },
  "variable": [
    {
      "key": "baseUrl",
      "value": "http://localhost:3001/api"
    },
    {
      "key": "webhookSecret",
      "value": "your_shopify_webhook_secret"
    }
  ],
  "item": [
    {
      "name": "Health Check",
      "request": {
        "method": "GET",
        "header": [],
        "url": {
          "raw": "{{baseUrl}}/../health",
          "host": ["{{baseUrl}}"],
          "path": ["..", "health"]
        }
      }
    }
  ]
}
```

### Environment Variables
Set up Postman environment with:
- `baseUrl`: `http://localhost:3001/api`
- `webhookSecret`: Your Shopify webhook secret
- `customerId`: Dynamic customer ID for testing
- `conversationId`: Dynamic conversation ID for testing
- `journeyId`: Dynamic journey ID for testing

## 🔍 Response Validation

### Success Response Format
```json
{
  "data": {
    // Response data
  },
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 100,
    "pages": 10
  }
}
```

### Error Response Format
```json
{
  "error": {
    "message": "Validation failed",
    "details": ["Field 'email' is required"]
  }
}
```

### Status Codes
- `200`: Success
- `201`: Created
- `204`: No Content (Delete)
- `400`: Bad Request
- `401`: Unauthorized
- `404`: Not Found
- `409`: Conflict
- `500`: Internal Server Error

## 🐛 Troubleshooting

### Common Issues

1. **HMAC Verification Failed**:
   - Ensure webhook secret matches server configuration
   - Verify payload is exactly as sent (no extra whitespace)
   - Check HMAC generation algorithm

2. **Database Connection Errors**:
   - Verify PostgreSQL is running
   - Check DATABASE_URL format
   - Ensure database exists and schema is loaded

3. **External API Errors**:
   - Verify API keys are configured
   - Check rate limits
   - Ensure phone numbers are in correct format

### Debug Mode
Enable debug logging by setting `LOG_LEVEL=debug` in your `.env` file.

---

**Happy Testing! 🚀**

For more information, refer to the main [README.md](README.md) file.
