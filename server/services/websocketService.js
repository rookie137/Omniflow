const WebSocket = require('ws');
const logger = require('../config/logger');

class WebSocketService {
  constructor(server) {
    this.wss = new WebSocket.Server({ 
      server,
      path: '/ws'
    });
    
    this.clients = new Map(); // Map to store client connections with metadata
    this.setupWebSocketServer();
  }

  setupWebSocketServer() {
    this.wss.on('connection', (ws, req) => {
      const clientId = this.generateClientId();
      const clientInfo = {
        id: clientId,
        ws: ws,
        ip: req.socket.remoteAddress,
        userAgent: req.headers['user-agent'],
        connectedAt: new Date(),
        isAlive: true,
        conversationId: null,
        userType: null // 'agent' or 'customer'
      };

      this.clients.set(clientId, clientInfo);
      
      logger.info('WebSocket client connected', {
        clientId,
        ip: clientInfo.ip,
        totalClients: this.clients.size
      });

      // Send welcome message
      this.sendToClient(clientId, {
        type: 'connection',
        data: {
          clientId,
          message: 'Connected to Omni-Flow WebSocket server'
        }
      });

      // Handle incoming messages
      ws.on('message', (data) => {
        try {
          const message = JSON.parse(data.toString());
          this.handleMessage(clientId, message);
        } catch (error) {
          logger.error('Invalid WebSocket message format', {
            clientId,
            error: error.message,
            data: data.toString()
          });
          
          this.sendToClient(clientId, {
            type: 'error',
            data: {
              message: 'Invalid message format. Expected JSON.'
            }
          });
        }
      });

      // Handle client disconnect
      ws.on('close', (code, reason) => {
        logger.info('WebSocket client disconnected', {
          clientId,
          code,
          reason: reason.toString(),
          totalClients: this.clients.size - 1
        });
        
        this.clients.delete(clientId);
      });

      // Handle WebSocket errors
      ws.on('error', (error) => {
        logger.error('WebSocket error', {
          clientId,
          error: error.message
        });
      });

      // Heartbeat mechanism
      ws.on('pong', () => {
        if (this.clients.has(clientId)) {
          this.clients.get(clientId).isAlive = true;
        }
      });
    });

    // Setup heartbeat interval
    this.heartbeatInterval = setInterval(() => {
      this.wss.clients.forEach((ws) => {
        const client = Array.from(this.clients.values()).find(c => c.ws === ws);
        if (client) {
          if (!client.isAlive) {
            logger.info('Terminating inactive WebSocket client', { clientId: client.id });
            ws.terminate();
            this.clients.delete(client.id);
            return;
          }
          
          client.isAlive = false;
          ws.ping();
        }
      });
    }, 30000); // Check every 30 seconds

    logger.info('WebSocket server initialized');
  }

  handleMessage(clientId, message) {
    const client = this.clients.get(clientId);
    if (!client) return;

    logger.debug('WebSocket message received', {
      clientId,
      messageType: message.type,
      data: message.data
    });

    switch (message.type) {
      case 'join_conversation':
        this.handleJoinConversation(clientId, message.data);
        break;
      
      case 'send_message':
        this.handleSendMessage(clientId, message.data);
        break;
      
      case 'agent_typing':
        this.handleAgentTyping(clientId, message.data);
        break;
      
      case 'set_user_type':
        this.handleSetUserType(clientId, message.data);
        break;
      
      default:
        logger.warn('Unknown WebSocket message type', {
          clientId,
          messageType: message.type
        });
        
        this.sendToClient(clientId, {
          type: 'error',
          data: {
            message: `Unknown message type: ${message.type}`
          }
        });
    }
  }

  handleJoinConversation(clientId, data) {
    const client = this.clients.get(clientId);
    if (!client) return;

    const { conversationId, userType } = data;
    
    client.conversationId = conversationId;
    client.userType = userType;

    logger.info('Client joined conversation', {
      clientId,
      conversationId,
      userType
    });

    // Notify other clients in the same conversation
    this.broadcastToConversation(conversationId, {
      type: 'user_joined',
      data: {
        userType,
        conversationId
      }
    }, clientId);
  }

  handleSendMessage(clientId, data) {
    const client = this.clients.get(clientId);
    if (!client || !client.conversationId) return;

    logger.info('WebSocket message sent', {
      clientId,
      conversationId: client.conversationId,
      messageLength: data.content?.length || 0
    });

    // Broadcast message to other clients in the conversation
    this.broadcastToConversation(client.conversationId, {
      type: 'new_message',
      data: {
        ...data,
        senderType: client.userType,
        timestamp: new Date().toISOString()
      }
    }, clientId);
  }

  handleAgentTyping(clientId, data) {
    const client = this.clients.get(clientId);
    if (!client || !client.conversationId) return;

    // Broadcast typing indicator to other clients in the conversation
    this.broadcastToConversation(client.conversationId, {
      type: 'agent_typing',
      data: {
        isTyping: data.isTyping,
        conversationId: client.conversationId
      }
    }, clientId);
  }

  handleSetUserType(clientId, data) {
    const client = this.clients.get(clientId);
    if (!client) return;

    client.userType = data.userType;
    
    logger.info('Client user type set', {
      clientId,
      userType: data.userType
    });
  }

  // Send message to a specific client
  sendToClient(clientId, message) {
    const client = this.clients.get(clientId);
    if (client && client.ws.readyState === WebSocket.OPEN) {
      try {
        client.ws.send(JSON.stringify(message));
      } catch (error) {
        logger.error('Failed to send WebSocket message', {
          clientId,
          error: error.message
        });
      }
    }
  }

  // Broadcast message to all clients in a conversation (except sender)
  broadcastToConversation(conversationId, message, excludeClientId = null) {
    let sentCount = 0;
    
    this.clients.forEach((client, clientId) => {
      if (client.conversationId === conversationId && 
          clientId !== excludeClientId && 
          client.ws.readyState === WebSocket.OPEN) {
        try {
          client.ws.send(JSON.stringify(message));
          sentCount++;
        } catch (error) {
          logger.error('Failed to broadcast WebSocket message', {
            clientId,
            conversationId,
            error: error.message
          });
        }
      }
    });

    logger.debug('Message broadcasted to conversation', {
      conversationId,
      sentCount,
      messageType: message.type
    });
  }

  // Broadcast message to all connected clients
  broadcast(message) {
    let sentCount = 0;
    
    this.clients.forEach((client, clientId) => {
      if (client.ws.readyState === WebSocket.OPEN) {
        try {
          client.ws.send(JSON.stringify(message));
          sentCount++;
        } catch (error) {
          logger.error('Failed to broadcast WebSocket message', {
            clientId,
            error: error.message
          });
        }
      }
    });

    logger.debug('Message broadcasted to all clients', {
      sentCount,
      messageType: message.type
    });
  }

  generateClientId() {
    return `client_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  // Get statistics about connected clients
  getStats() {
    const stats = {
      totalClients: this.clients.size,
      agents: 0,
      customers: 0,
      conversations: new Set()
    };

    this.clients.forEach(client => {
      if (client.userType === 'agent') stats.agents++;
      if (client.userType === 'customer') stats.customers++;
      if (client.conversationId) stats.conversations.add(client.conversationId);
    });

    stats.activeConversations = stats.conversations.size;
    delete stats.conversations;

    return stats;
  }

  // Cleanup method
  close() {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
    }
    
    this.wss.close(() => {
      logger.info('WebSocket server closed');
    });
  }
}

module.exports = WebSocketService;
