# Omni-Flow: Multi-Channel Communication Platform

![Omni-Flow Logo](https://img.shields.io/badge/Omni--Flow-Multi--Channel%20CRM-blue?style=for-the-badge&logo=zap)

A production-ready, full-stack multi-channel communication platform that unifies customer conversations across WhatsApp, Email, SMS, and Web Chat. Built with modern technologies and designed for e-commerce businesses to automate customer engagement through intelligent journey workflows.

## 🚀 Features

### Core Functionality
- **Unified Inbox**: Manage conversations across all channels in one interface
- **Real-time Communication**: WebSocket-powered live messaging
- **Journey Automation**: Trigger-based customer engagement workflows
- **Multi-Channel Support**: WhatsApp, Email, SMS, and Web Chat
- **Shopify Integration**: Seamless e-commerce platform connectivity
- **Customer Management**: Comprehensive customer database and profiles

### Technical Highlights
- **Production-Ready**: Robust error handling, logging, and monitoring
- **Scalable Architecture**: Microservices-ready design
- **Security First**: HMAC webhook verification, input validation
- **Real-time Updates**: WebSocket integration for live messaging
- **Modern UI**: React 18+ with Tailwind CSS
- **Database Integrity**: PostgreSQL with proper foreign key constraints
- **Docker Support**: Easy deployment with Docker Compose

## 🏗️ Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   React Client  │    │  Express Server │    │   PostgreSQL    │
│                 │◄──►│                 │◄──►│    Database     │
│  - Dashboard    │    │  - REST APIs    │    │  - Customers    │
│  - Conversations│    │  - WebSockets   │    │  - Conversations│
│  - Journeys     │    │  - Journey Eng. │    │  - Messages     │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │
         │              ┌─────────────────┐
         │              │  External APIs  │
         │              │                 │
         └──────────────┤  - Shopify      │
                        │  - Twilio       │
                        │  - SendGrid     │
                        └─────────────────┘
```

## 🛠️ Technology Stack

### Backend
- **Runtime**: Node.js v20 (LTS)
- **Framework**: Express.js 4+
- **Database**: PostgreSQL 15+
- **Real-time**: WebSocket (`ws` library)
- **Logging**: Winston
- **Validation**: Joi
- **Security**: Helmet, CORS

### Frontend
- **Framework**: React 18+
- **Styling**: Tailwind CSS 3+
- **State Management**: React Context API
- **HTTP Client**: Axios
- **UI Components**: Lucide React Icons
- **Notifications**: React Hot Toast

### External Integrations
- **E-commerce**: Shopify API
- **Messaging**: Twilio API (WhatsApp, SMS)
- **Email**: SendGrid API
- **Webhooks**: Secure HMAC verification

## 📋 Prerequisites

Before running Omni-Flow, ensure you have:

- **Node.js** v20 or higher
- **PostgreSQL** 15 or higher
- **Docker & Docker Compose** (optional, for containerized deployment)
- **API Keys** for external services:
  - Shopify webhook secret
  - Twilio Account SID and Auth Token
  - SendGrid API Key

## 🚀 Quick Start

### 1. Clone the Repository

```bash
git clone <repository-url>
cd omni-flow
```

### 2. Environment Setup

Create environment file for the server:

```bash
cp server/.env.example server/.env
```

Edit `server/.env` with your configuration:

```env
DATABASE_URL=postgresql://user:password@localhost:5432/omniflow
SHOPIFY_API_SECRET=your_shopify_webhook_secret
TWILIO_ACCOUNT_SID=your_twilio_sid
TWILIO_AUTH_TOKEN=your_twilio_token
TWILIO_PHONE_NUMBER=your_twilio_whatsapp_number
SENDGRID_API_KEY=your_sendgrid_key
SENDGRID_VERIFIED_EMAIL=your_sendgrid_from_email
SERVER_PORT=3001
```

### 3. Database Setup

#### Option A: Using Docker Compose (Recommended)

```bash
# Start PostgreSQL and server
docker-compose up -d postgres

# Wait for database to be ready, then start the server
docker-compose up server
```

#### Option B: Local PostgreSQL

```bash
# Create database
createdb omniflow

# Run schema
psql omniflow < server/database/schema.sql
```

### 4. Install Dependencies

```bash
# Install server dependencies
cd server
npm install

# Install client dependencies
cd ../client
npm install
```

### 5. Start the Application

#### Development Mode

```bash
# Terminal 1: Start server
cd server
npm run dev

# Terminal 2: Start client
cd client
npm start
```

#### Production Mode with Docker

```bash
# Build and start all services
docker-compose up --build
```

### 6. Access the Application

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:3001
- **Health Check**: http://localhost:3001/health

## 📊 Database Schema

The application uses a robust PostgreSQL schema with proper relationships and constraints:

```sql
-- Core Tables
customers (id, shopify_customer_id, name, email, phone_number, created_at)
conversations (id, customer_id, channel, last_message_at, created_at)
messages (id, conversation_id, content, direction, status, timestamp, sender_type)

-- Journey Automation
journeys (id, name, trigger_event, is_active, created_at, updated_at)
journey_steps (id, journey_id, step_order, channel, message_template, delay_seconds)
journey_executions (id, journey_id, customer_id, status, current_step, started_at)
```

## 🔌 API Endpoints

### Conversations
- `GET /api/conversations` - List conversations with pagination
- `GET /api/conversations/:id` - Get conversation with messages
- `POST /api/conversations` - Create new conversation
- `PUT /api/conversations/:id/mark-read` - Mark as read

### Messages
- `GET /api/messages` - List messages with filters
- `POST /api/messages/send` - Send message via channel
- `PUT /api/messages/:id/status` - Update message status

### Customers
- `GET /api/customers` - List customers with search
- `GET /api/customers/:id` - Get customer details
- `POST /api/customers` - Create new customer
- `PUT /api/customers/:id` - Update customer

### Journeys
- `GET /api/journeys` - List automation journeys
- `POST /api/journeys` - Create new journey
- `PUT /api/journeys/:id` - Update journey
- `POST /api/journeys/:id/toggle` - Toggle active status

### Webhooks
- `POST /api/webhooks/shopify` - Shopify webhook handler
- `POST /api/webhooks/twilio` - Twilio webhook handler
- `POST /api/webhooks/sendgrid` - SendGrid webhook handler

## 🔐 Security Features

### Webhook Security
- **HMAC Verification**: All Shopify webhooks verified with HMAC-SHA256
- **Timing Attack Protection**: Uses `crypto.timingSafeEqual()`
- **Request Validation**: Comprehensive input validation with Joi

### API Security
- **Helmet**: Security headers protection
- **CORS**: Configurable cross-origin resource sharing
- **Input Validation**: All endpoints validate request data
- **Error Handling**: Secure error responses without data leakage

## 🤖 Journey Automation

### Trigger Events
- `abandoned_cart` - Customer abandons shopping cart
- `customer_created` - New customer registration
- `order_placed` - Order confirmation
- `order_paid` - Payment confirmation

### Example Journey Configuration

```json
{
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
      "message_template": "Don't miss out! Get 10% off with code SAVE10",
      "delay_seconds": 86400
    }
  ]
}
```

## 🧪 Testing

### API Testing with cURL

#### Create a Journey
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

#### Simulate Shopify Webhook
```bash
# Generate HMAC signature for webhook
WEBHOOK_SECRET="your_shopify_webhook_secret"
PAYLOAD='{"customer":{"id":123,"first_name":"John","last_name":"Doe","email":"john@example.com"}}'
SIGNATURE=$(echo -n "$PAYLOAD" | openssl dgst -sha256 -hmac "$WEBHOOK_SECRET" -binary | base64)

curl -X POST http://localhost:3001/api/webhooks/shopify \
  -H "Content-Type: application/json" \
  -H "X-Shopify-Hmac-Sha256: $SIGNATURE" \
  -H "X-Shopify-Topic: customers/create" \
  -d "$PAYLOAD"
```

#### Send a Message
```bash
curl -X POST http://localhost:3001/api/messages/send \
  -H "Content-Type: application/json" \
  -d '{
    "conversation_id": 1,
    "content": "Hello! How can I help you today?",
    "channel": "whatsapp"
  }'
```

### Health Check
```bash
curl http://localhost:3001/health
```

## 🔧 Configuration

### Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `DATABASE_URL` | PostgreSQL connection string | Yes |
| `SHOPIFY_API_SECRET` | Shopify webhook secret for HMAC verification | Yes |
| `TWILIO_ACCOUNT_SID` | Twilio account identifier | Yes |
| `TWILIO_AUTH_TOKEN` | Twilio authentication token | Yes |
| `TWILIO_PHONE_NUMBER` | Twilio WhatsApp business number | Yes |
| `SENDGRID_API_KEY` | SendGrid API key for email delivery | Yes |
| `SENDGRID_VERIFIED_EMAIL` | Verified sender email address | Yes |
| `SERVER_PORT` | Server port (default: 3001) | No |
| `NODE_ENV` | Environment (development/production) | No |
| `LOG_LEVEL` | Logging level (debug/info/warn/error) | No |

### Client Configuration

Create `client/.env` for frontend configuration:

```env
REACT_APP_API_URL=http://localhost:3001/api
REACT_APP_WS_URL=ws://localhost:3001/ws
```

## 📁 Project Structure

```
omni-flow/
├── client/                 # React frontend application
│   ├── public/            # Static assets
│   ├── src/
│   │   ├── components/    # Reusable UI components
│   │   ├── contexts/      # React context providers
│   │   ├── pages/         # Page components
│   │   ├── services/      # API service layer
│   │   └── utils/         # Utility functions
│   ├── package.json
│   └── tailwind.config.js
├── server/                # Node.js backend application
│   ├── config/           # Configuration files
│   ├── database/         # Database schema and migrations
│   ├── routes/           # Express route handlers
│   ├── services/         # Business logic services
│   ├── logs/             # Application logs
│   ├── package.json
│   ├── server.js         # Main server entry point
│   └── .env.example      # Environment variables template
├── docker-compose.yml    # Docker services configuration
└── README.md            # This file
```

## 🚀 Deployment

### Docker Deployment (Recommended)

1. **Configure Environment**:
   ```bash
   cp server/.env.example server/.env
   # Edit server/.env with your production values
   ```

2. **Build and Deploy**:
   ```bash
   docker-compose up --build -d
   ```

3. **Verify Deployment**:
   ```bash
   curl http://localhost:3001/health
   ```

### Manual Deployment

1. **Server Setup**:
   ```bash
   cd server
   npm ci --production
   npm start
   ```

2. **Client Build**:
   ```bash
   cd client
   npm ci
   npm run build
   # Serve build/ directory with your web server
   ```

## 🔍 Monitoring & Logging

### Application Logs
- **Location**: `server/logs/`
- **Files**: `combined.log`, `error.log`
- **Format**: Structured JSON logging with Winston

### Health Monitoring
- **Endpoint**: `GET /health`
- **Response**: System status, uptime, environment info

### WebSocket Statistics
- **Real-time connection monitoring**
- **Client connection tracking**
- **Message delivery status**

## 🤝 Contributing

1. **Fork the repository**
2. **Create a feature branch**: `git checkout -b feature/amazing-feature`
3. **Commit changes**: `git commit -m 'Add amazing feature'`
4. **Push to branch**: `git push origin feature/amazing-feature`
5. **Open a Pull Request**

### Development Guidelines
- Follow existing code style and patterns
- Add tests for new functionality
- Update documentation for API changes
- Ensure all tests pass before submitting

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support & Troubleshooting

### Common Issues

#### Database Connection Errors
```bash
# Check PostgreSQL is running
pg_isready -h localhost -p 5432

# Verify database exists
psql -l | grep omniflow
```

#### WebSocket Connection Issues
- Ensure server is running on correct port
- Check firewall settings for WebSocket connections
- Verify CORS configuration for cross-origin requests

#### External API Integration
- Verify API keys are correctly configured
- Check API rate limits and quotas
- Review webhook endpoint accessibility

### Getting Help
- **Issues**: Create a GitHub issue with detailed description
- **Documentation**: Check inline code comments and JSDoc
- **Logs**: Review application logs in `server/logs/`

## 🎯 Roadmap

### Upcoming Features
- [ ] Advanced analytics dashboard
- [ ] Multi-language support
- [ ] Voice message support
- [ ] AI-powered response suggestions
- [ ] Advanced journey builder UI
- [ ] Mobile application
- [ ] Advanced reporting and exports
- [ ] Integration marketplace

### Performance Improvements
- [ ] Redis caching layer
- [ ] Database query optimization
- [ ] CDN integration for static assets
- [ ] Horizontal scaling support

---

**Built with ❤️ for modern customer communication**

*Omni-Flow v1.0.0 - Production Ready Multi-Channel CRM*
