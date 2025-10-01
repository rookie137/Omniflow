# Omni-Flow - Multi-Channel Communication Platform

## Project Overview
Omni-Flow is a unified dashboard for managing e-commerce customer conversations across WhatsApp, Email, and live website chat. This production-ready platform integrates with Shopify to trigger automated communication journeys, demonstrating advanced full-stack development and API integration capabilities.

## Core Functionality
- **Unified Inbox**: Seamless conversation threading across multiple communication channels
- **Shopify Integration**: Automated cart abandonment detection and customer journey triggers
- **Real-time Communication**: WebSocket-based live chat functionality with instant message delivery
- **Journey Automation**: Configurable multi-step communication workflows with scheduling
- **Third-party APIs**: Deep integration with Twilio (WhatsApp), SendGrid (Email), and Shopify webhooks

## Technical Architecture
- **Backend**: Node.js v20 (LTS) with Express.js 4+ framework
- **Frontend**: React 18+ with Tailwind CSS 3+ for modern, responsive design
- **Database**: PostgreSQL 15+ with optimized indexing and foreign key constraints
- **Real-time**: WebSocket server using `ws` library for bidirectional communication
- **Security**: HMAC signature verification for Shopify webhooks and secure API endpoints

## Key Features
1. **Multi-Channel Conversation Management**: Thread messages from WhatsApp, email, and web chat into unified customer conversations
2. **Automated Journey Execution**: Trigger personalized communication sequences based on customer behavior
3. **Webhook Processing**: Secure handling of Shopify cart abandonment and customer update events
4. **Live Chat Widget**: Embeddable web chat with reconnection logic and real-time messaging
5. **Agent Dashboard**: Comprehensive interface for managing customer interactions across all channels

## Business Value
This platform addresses critical e-commerce communication challenges by:
- Unifying customer conversations across multiple touchpoints for complete context
- Automating timely follow-ups for cart abandonment and customer engagement
- Reducing response times through real-time notification and messaging systems
- Providing complete customer interaction history for better service quality
- Scaling customer support operations through intelligent routing and automation

## Technical Highlights
- **Microservice-Ready Architecture**: Monorepo structure with clear service boundaries
- **Event-Driven Design**: Webhook-based integration with external platforms
- **Fault-Tolerant Processing**: Robust error handling and retry mechanisms for external API calls
- **Secure Integration**: HMAC signature verification and API key management
- **Comprehensive Testing**: Postman collection and curl commands for complete API validation

## Database Schema
- **Customers**: Shopify integration with unique customer identification
- **Conversations**: Channel-agnostic conversation management with last message tracking
- **Messages**: Directional message storage with delivery status and timestamps
- **Journeys**: Configurable automation workflows with trigger event management
- **Journey Steps**: Detailed step configuration with channel, template, and timing specifications

## API Integration
- **Shopify API**: Cart abandonment webhooks with secure signature verification
- **Twilio API**: WhatsApp message sending and receiving with webhook handling
- **SendGrid API**: Email delivery with template support and delivery tracking
- **WebSocket API**: Real-time bidirectional communication for live chat functionality

## Demo Flow
1. Customer adds items to Shopify cart but abandons checkout
2. Shopify fires webhook to Omni-Flow with cart details
3. System identifies customer and triggers automated journey
4. Personalized WhatsApp message sent after configured delay
5. Customer response creates unified conversation thread
6. Agent can respond through dashboard, choosing appropriate channel

## Production Readiness
- **Docker Deployment**: Complete containerization with docker-compose.yml
- **Environment Configuration**: Comprehensive .env.example with all required variables
- **API Documentation**: Complete endpoint documentation with example requests
- **Testing Suite**: End-to-end validation scripts and webhook simulation tools
- **Monitoring**: Structured logging and error tracking throughout the application

This project demonstrates expertise in building complex, real-time communication platforms with multiple API integrations, event-driven architecture, and production-ready deployment configurations.
