// Load environment variables from .env file into process.env
require('dotenv').config();

// Import required Node.js modules and third-party packages
const express = require('express');        // Web application framework for Node.js
const cors = require('cors');              // Cross-Origin Resource Sharing middleware
const helmet = require('helmet');          // Security middleware that sets various HTTP headers
const WebSocket = require('ws');           // WebSocket library for real-time communication
const http = require('http');              // Node.js HTTP server module
const path = require('path');              // Node.js path utilities for file system operations
const fs = require('fs');                  // Node.js file system operations

// Import custom configuration modules
const logger = require('./config/logger');     // Winston-based logging configuration
const database = require('./config/database'); // PostgreSQL database connection and configuration

// Import API route handlers for different endpoints
const journeyRoutes = require('./routes/journeys');           // Journey management and execution routes
const webhookRoutes = require('./routes/webhooks');           // Shopify webhook handling routes
const messageRoutes = require('./routes/messages');           // Message sending and receiving routes
const conversationRoutes = require('./routes/conversations'); // Conversation management routes
const customerRoutes = require('./routes/customers');         // Customer data management routes

// Import service modules for business logic
const WebSocketService = require('./services/websocketService'); // Real-time WebSocket communication service

// Initialize Express application and HTTP server
const app = express();                    // Create Express application instance
const server = http.createServer(app);    // Create HTTP server with Express app

// Ensure logs directory exists for Winston logging
const logsDir = path.join(__dirname, 'logs');
if (!fs.existsSync(logsDir)) {
  // Create logs directory recursively if it doesn't exist
  fs.mkdirSync(logsDir, { recursive: true });
}

// Configure Express middleware stack for security, parsing, and CORS
// Helmet middleware for security headers and XSS protection
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],                    // Only allow resources from same origin by default
      styleSrc: ["'self'", "'unsafe-inline'"],  // Allow inline styles for CSS frameworks
      scriptSrc: ["'self'"],                    // Only allow scripts from same origin
      imgSrc: ["'self'", "data:", "https:"],    // Allow images from same origin, data URLs, and HTTPS
    },
  },
}));

// CORS middleware to allow cross-origin requests from frontend
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:3000',  // Allow requests from frontend URL
  credentials: true                                           // Allow cookies and credentials
}));

// Body parsing middleware with increased limits for file uploads
app.use(express.json({ limit: '10mb' }));                           // Parse JSON requests up to 10MB
app.use(express.urlencoded({ extended: true, limit: '10mb' }));     // Parse URL-encoded data up to 10MB

// Request logging middleware
app.use((req, res, next) => {
  logger.info(`${req.method} ${req.path}`, {
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    body: req.method === 'POST' ? req.body : undefined
  });
  next();
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development'
  });
});

// API Routes
app.use('/api/journeys', journeyRoutes);
app.use('/api/webhooks', webhookRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/conversations', conversationRoutes);
app.use('/api/customers', customerRoutes);

// Error handling middleware
app.use((err, req, res, next) => {
  logger.error('Unhandled error:', {
    error: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method
  });

  res.status(err.status || 500).json({
    error: {
      message: process.env.NODE_ENV === 'production' 
        ? 'Internal server error' 
        : err.message,
      ...(process.env.NODE_ENV !== 'production' && { stack: err.stack })
    }
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    error: {
      message: 'Route not found',
      path: req.originalUrl
    }
  });
});

// Initialize WebSocket server
const wsService = new WebSocketService(server);

// Graceful shutdown
const gracefulShutdown = async (signal) => {
  logger.info(`Received ${signal}. Starting graceful shutdown...`);
  
  server.close(async () => {
    logger.info('HTTP server closed');
    
    try {
      await database.close();
      logger.info('Database connection closed');
      process.exit(0);
    } catch (error) {
      logger.error('Error during shutdown:', error);
      process.exit(1);
    }
  });

  // Force close after 10 seconds
  setTimeout(() => {
    logger.error('Could not close connections in time, forcefully shutting down');
    process.exit(1);
  }, 10000);
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Start server
const PORT = process.env.SERVER_PORT || 3001;

const startServer = async () => {
  try {
    // Connect to database
    await database.connect();
    
    // Start HTTP server
    server.listen(PORT, () => {
      logger.info(`Omni-Flow server started on port ${PORT}`, {
        environment: process.env.NODE_ENV || 'development',
        port: PORT
      });
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();
