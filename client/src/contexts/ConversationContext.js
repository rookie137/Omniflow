import React, { createContext, useContext, useReducer, useEffect } from 'react';
import { conversationAPI } from '../services/api';
import toast from 'react-hot-toast';

const ConversationContext = createContext();

// Action types
const ACTIONS = {
  SET_LOADING: 'SET_LOADING',
  SET_CONVERSATIONS: 'SET_CONVERSATIONS',
  SET_ACTIVE_CONVERSATION: 'SET_ACTIVE_CONVERSATION',
  ADD_MESSAGE: 'ADD_MESSAGE',
  UPDATE_CONVERSATION: 'UPDATE_CONVERSATION',
  SET_MESSAGES: 'SET_MESSAGES',
  SET_ERROR: 'SET_ERROR',
  MARK_AS_READ: 'MARK_AS_READ',
  SET_TYPING: 'SET_TYPING',
  UPDATE_MESSAGE_STATUS: 'UPDATE_MESSAGE_STATUS'
};

// Initial state
const initialState = {
  conversations: [],
  activeConversation: null,
  messages: [],
  loading: false,
  error: null,
  typingUsers: new Set(),
  pagination: {
    page: 1,
    limit: 20,
    total: 0,
    pages: 0
  }
};

// Reducer
function conversationReducer(state, action) {
  switch (action.type) {
    case ACTIONS.SET_LOADING:
      return {
        ...state,
        loading: action.payload
      };

    case ACTIONS.SET_CONVERSATIONS:
      return {
        ...state,
        conversations: action.payload.data || [],
        pagination: action.payload.pagination || state.pagination,
        loading: false,
        error: null
      };

    case ACTIONS.SET_ACTIVE_CONVERSATION:
      return {
        ...state,
        activeConversation: action.payload,
        messages: action.payload?.messages || []
      };

    case ACTIONS.SET_MESSAGES:
      return {
        ...state,
        messages: action.payload
      };

    case ACTIONS.ADD_MESSAGE:
      const newMessage = action.payload;
      const updatedMessages = [...state.messages, newMessage];
      
      // Update conversation's last message time
      const updatedConversations = state.conversations.map(conv => 
        conv.id === newMessage.conversation_id 
          ? { 
              ...conv, 
              last_message_time: newMessage.timestamp,
              last_message_content: newMessage.content,
              last_message_direction: newMessage.direction,
              unread_count: newMessage.direction === 'inbound' ? (conv.unread_count || 0) + 1 : conv.unread_count
            }
          : conv
      );

      return {
        ...state,
        messages: updatedMessages,
        conversations: updatedConversations
      };

    case ACTIONS.UPDATE_CONVERSATION:
      return {
        ...state,
        conversations: state.conversations.map(conv =>
          conv.id === action.payload.id ? { ...conv, ...action.payload } : conv
        )
      };

    case ACTIONS.MARK_AS_READ:
      const conversationId = action.payload;
      return {
        ...state,
        messages: state.messages.map(msg =>
          msg.conversation_id === conversationId && msg.direction === 'inbound'
            ? { ...msg, status: 'read' }
            : msg
        ),
        conversations: state.conversations.map(conv =>
          conv.id === conversationId
            ? { ...conv, unread_count: 0 }
            : conv
        )
      };

    case ACTIONS.SET_TYPING:
      const { userId, isTyping } = action.payload;
      const newTypingUsers = new Set(state.typingUsers);
      
      if (isTyping) {
        newTypingUsers.add(userId);
      } else {
        newTypingUsers.delete(userId);
      }

      return {
        ...state,
        typingUsers: newTypingUsers
      };

    case ACTIONS.UPDATE_MESSAGE_STATUS:
      return {
        ...state,
        messages: state.messages.map(msg =>
          msg.id === action.payload.messageId
            ? { ...msg, status: action.payload.status }
            : msg
        )
      };

    case ACTIONS.SET_ERROR:
      return {
        ...state,
        error: action.payload,
        loading: false
      };

    default:
      return state;
  }
}

// Provider component
export function ConversationProvider({ children }) {
  const [state, dispatch] = useReducer(conversationReducer, initialState);

  // Load conversations
  const loadConversations = async (filters = {}) => {
    try {
      dispatch({ type: ACTIONS.SET_LOADING, payload: true });
      const response = await conversationAPI.getConversations(filters);
      dispatch({ type: ACTIONS.SET_CONVERSATIONS, payload: response });
    } catch (error) {
      console.error('Error loading conversations:', error);
      dispatch({ type: ACTIONS.SET_ERROR, payload: error.message });
      toast.error('Failed to load conversations');
    }
  };

  // Load specific conversation with messages
  const loadConversation = async (conversationId) => {
    try {
      dispatch({ type: ACTIONS.SET_LOADING, payload: true });
      const response = await conversationAPI.getConversation(conversationId);
      dispatch({ type: ACTIONS.SET_ACTIVE_CONVERSATION, payload: response.data });
      
      // Mark as read
      if (response.data.unread_count > 0) {
        await markAsRead(conversationId);
      }
    } catch (error) {
      console.error('Error loading conversation:', error);
      dispatch({ type: ACTIONS.SET_ERROR, payload: error.message });
      toast.error('Failed to load conversation');
    }
  };

  // Send message
  const sendMessage = async (conversationId, content, channel) => {
    try {
      const response = await conversationAPI.sendMessage({
        conversation_id: conversationId,
        content,
        channel
      });

      // Add message to state immediately for optimistic UI
      const optimisticMessage = {
        id: Date.now(), // Temporary ID
        conversation_id: conversationId,
        content,
        direction: 'outbound',
        sender_type: 'agent',
        status: 'pending',
        timestamp: new Date().toISOString()
      };

      dispatch({ type: ACTIONS.ADD_MESSAGE, payload: optimisticMessage });

      // Update with actual response
      if (response.data.message) {
        dispatch({ 
          type: ACTIONS.UPDATE_MESSAGE_STATUS, 
          payload: { 
            messageId: optimisticMessage.id, 
            status: response.data.message.status 
          }
        });
      }

      return response.data;
    } catch (error) {
      console.error('Error sending message:', error);
      toast.error('Failed to send message');
      throw error;
    }
  };

  // Mark conversation as read
  const markAsRead = async (conversationId) => {
    try {
      await conversationAPI.markAsRead(conversationId);
      dispatch({ type: ACTIONS.MARK_AS_READ, payload: conversationId });
    } catch (error) {
      console.error('Error marking as read:', error);
    }
  };

  // Add message from WebSocket
  const addMessage = (message) => {
    dispatch({ type: ACTIONS.ADD_MESSAGE, payload: message });
  };

  // Update typing status
  const setTyping = (userId, isTyping) => {
    dispatch({ type: ACTIONS.SET_TYPING, payload: { userId, isTyping } });
  };

  // Set active conversation
  const setActiveConversation = (conversation) => {
    dispatch({ type: ACTIONS.SET_ACTIVE_CONVERSATION, payload: conversation });
  };

  // Load conversations on mount
  useEffect(() => {
    loadConversations();
  }, []);

  const value = {
    ...state,
    loadConversations,
    loadConversation,
    sendMessage,
    markAsRead,
    addMessage,
    setTyping,
    setActiveConversation
  };

  return (
    <ConversationContext.Provider value={value}>
      {children}
    </ConversationContext.Provider>
  );
}

// Hook to use conversation context
export function useConversation() {
  const context = useContext(ConversationContext);
  if (!context) {
    throw new Error('useConversation must be used within a ConversationProvider');
  }
  return context;
}
