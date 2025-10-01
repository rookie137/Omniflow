import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { useConversation } from './ConversationContext';
import toast from 'react-hot-toast';

const WebSocketContext = createContext();

const WS_URL = process.env.REACT_APP_WS_URL || 'ws://localhost:3001/ws';

export function WebSocketProvider({ children }) {
  const [isConnected, setIsConnected] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState('disconnected');
  const wsRef = useRef(null);
  const reconnectTimeoutRef = useRef(null);
  const reconnectAttempts = useRef(0);
  const maxReconnectAttempts = 5;
  const reconnectDelay = 3000;

  const { addMessage, setTyping } = useConversation();

  const connect = () => {
    try {
      setConnectionStatus('connecting');
      wsRef.current = new WebSocket(WS_URL);

      wsRef.current.onopen = () => {
        console.log('WebSocket connected');
        setIsConnected(true);
        setConnectionStatus('connected');
        reconnectAttempts.current = 0;

        // Set user type as agent
        send({
          type: 'set_user_type',
          data: { userType: 'agent' }
        });

        toast.success('Connected to real-time updates');
      };

      wsRef.current.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);
          handleMessage(message);
        } catch (error) {
          console.error('Error parsing WebSocket message:', error);
        }
      };

      wsRef.current.onclose = (event) => {
        console.log('WebSocket disconnected:', event.code, event.reason);
        setIsConnected(false);
        setConnectionStatus('disconnected');

        // Attempt to reconnect if not a manual close
        if (event.code !== 1000 && reconnectAttempts.current < maxReconnectAttempts) {
          setConnectionStatus('reconnecting');
          reconnectTimeoutRef.current = setTimeout(() => {
            reconnectAttempts.current++;
            console.log(`Reconnection attempt ${reconnectAttempts.current}/${maxReconnectAttempts}`);
            connect();
          }, reconnectDelay * Math.pow(2, reconnectAttempts.current)); // Exponential backoff
        } else if (reconnectAttempts.current >= maxReconnectAttempts) {
          setConnectionStatus('failed');
          toast.error('Failed to connect to real-time updates');
        }
      };

      wsRef.current.onerror = (error) => {
        console.error('WebSocket error:', error);
        setConnectionStatus('error');
      };
    } catch (error) {
      console.error('Error creating WebSocket connection:', error);
      setConnectionStatus('error');
    }
  };

  const disconnect = () => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
    }
    
    if (wsRef.current) {
      wsRef.current.close(1000, 'Manual disconnect');
    }
    
    setIsConnected(false);
    setConnectionStatus('disconnected');
  };

  const send = (message) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(message));
      return true;
    } else {
      console.warn('WebSocket not connected, message not sent:', message);
      return false;
    }
  };

  const handleMessage = (message) => {
    console.log('WebSocket message received:', message);

    switch (message.type) {
      case 'connection':
        console.log('Connection established:', message.data);
        break;

      case 'new_message':
        // Add new message to conversation
        if (message.data) {
          addMessage({
            id: Date.now(), // Generate temporary ID
            conversation_id: message.data.conversationId,
            content: message.data.content,
            direction: message.data.senderType === 'agent' ? 'outbound' : 'inbound',
            sender_type: message.data.senderType,
            status: 'delivered',
            timestamp: message.data.timestamp || new Date().toISOString()
          });

          // Show notification for inbound messages
          if (message.data.senderType === 'customer') {
            toast.success('New message received');
          }
        }
        break;

      case 'agent_typing':
        // Handle typing indicator
        if (message.data) {
          setTyping(message.data.userId || 'agent', message.data.isTyping);
        }
        break;

      case 'user_joined':
        console.log('User joined conversation:', message.data);
        break;

      case 'conversation_updated':
        // Handle conversation updates
        console.log('Conversation updated:', message.data);
        break;

      case 'error':
        console.error('WebSocket error message:', message.data);
        toast.error(message.data.message || 'WebSocket error occurred');
        break;

      default:
        console.log('Unknown message type:', message.type);
    }
  };

  // Join a specific conversation
  const joinConversation = (conversationId) => {
    return send({
      type: 'join_conversation',
      data: {
        conversationId,
        userType: 'agent'
      }
    });
  };

  // Send typing indicator
  const sendTyping = (conversationId, isTyping) => {
    return send({
      type: 'agent_typing',
      data: {
        conversationId,
        isTyping
      }
    });
  };

  // Send message through WebSocket (for web chat)
  const sendWebSocketMessage = (conversationId, content) => {
    return send({
      type: 'send_message',
      data: {
        conversationId,
        content,
        channel: 'web_chat'
      }
    });
  };

  // Connect on mount
  useEffect(() => {
    connect();

    // Cleanup on unmount
    return () => {
      disconnect();
    };
  }, []);

  // Ping to keep connection alive
  useEffect(() => {
    if (!isConnected) return;

    const pingInterval = setInterval(() => {
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.ping?.();
      }
    }, 30000); // Ping every 30 seconds

    return () => clearInterval(pingInterval);
  }, [isConnected]);

  const value = {
    isConnected,
    connectionStatus,
    connect,
    disconnect,
    send,
    joinConversation,
    sendTyping,
    sendWebSocketMessage
  };

  return (
    <WebSocketContext.Provider value={value}>
      {children}
    </WebSocketContext.Provider>
  );
}

export function useWebSocket() {
  const context = useContext(WebSocketContext);
  if (!context) {
    throw new Error('useWebSocket must be used within a WebSocketProvider');
  }
  return context;
}
