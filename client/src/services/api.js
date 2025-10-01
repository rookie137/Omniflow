import axios from 'axios';

// Create axios instance with base configuration
const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || '/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor
api.interceptors.request.use(
  (config) => {
    // Add auth token if available
    const token = localStorage.getItem('auth_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor
api.interceptors.response.use(
  (response) => {
    return response.data;
  },
  (error) => {
    const message = error.response?.data?.error?.message || error.message || 'An error occurred';
    
    // Handle specific error codes
    if (error.response?.status === 401) {
      // Handle unauthorized - redirect to login if needed
      localStorage.removeItem('auth_token');
    }
    
    return Promise.reject(new Error(message));
  }
);

// Conversation API
export const conversationAPI = {
  getConversations: (params = {}) => api.get('/conversations', { params }),
  getConversation: (id) => api.get(`/conversations/${id}`),
  createConversation: (data) => api.post('/conversations', data),
  markAsRead: (id) => api.put(`/conversations/${id}/mark-read`),
  deleteConversation: (id) => api.delete(`/conversations/${id}`),
  getCustomerConversations: (customerId) => api.get(`/conversations/customer/${customerId}`),
  getStats: (params = {}) => api.get('/conversations/stats/overview', { params }),
};

// Message API
export const messageAPI = {
  getMessages: (params = {}) => api.get('/messages', { params }),
  getMessage: (id) => api.get(`/messages/${id}`),
  createMessage: (data) => api.post('/messages', data),
  sendMessage: (data) => api.post('/messages/send', data),
  updateMessageStatus: (id, status) => api.put(`/messages/${id}/status`, { status }),
  deleteMessage: (id) => api.delete(`/messages/${id}`),
  getConversationMessages: (conversationId, params = {}) => 
    api.get(`/messages/conversation/${conversationId}`, { params }),
};

// Customer API
export const customerAPI = {
  getCustomers: (params = {}) => api.get('/customers', { params }),
  getCustomer: (id) => api.get(`/customers/${id}`),
  createCustomer: (data) => api.post('/customers', data),
  updateCustomer: (id, data) => api.put(`/customers/${id}`, data),
  deleteCustomer: (id) => api.delete(`/customers/${id}`),
  searchCustomers: (query, limit = 10) => 
    api.get('/customers/search/query', { params: { q: query, limit } }),
  getStats: (params = {}) => api.get('/customers/stats/overview', { params }),
  mergeCustomers: (id, mergeWithId) => 
    api.post(`/customers/${id}/merge`, { merge_with_customer_id: mergeWithId }),
};

// Journey API
export const journeyAPI = {
  getJourneys: (params = {}) => api.get('/journeys', { params }),
  getJourney: (id) => api.get(`/journeys/${id}`),
  createJourney: (data) => api.post('/journeys', data),
  updateJourney: (id, data) => api.put(`/journeys/${id}`, data),
  deleteJourney: (id) => api.delete(`/journeys/${id}`),
  toggleJourney: (id) => api.post(`/journeys/${id}/toggle`),
  getJourneyExecutions: (id, params = {}) => 
    api.get(`/journeys/${id}/executions`, { params }),
};

// Webhook API (for testing)
export const webhookAPI = {
  simulateShopifyWebhook: (data) => api.post('/webhooks/shopify', data),
  testTwilioWebhook: (data) => api.post('/webhooks/twilio', data),
  testSendGridWebhook: (data) => api.post('/webhooks/sendgrid', data),
};

// Analytics API
export const analyticsAPI = {
  getDashboardStats: (timeframe = '24h') => 
    api.get('/analytics/dashboard', { params: { timeframe } }),
  getMessageStats: (params = {}) => 
    api.get('/analytics/messages', { params }),
  getChannelStats: (params = {}) => 
    api.get('/analytics/channels', { params }),
  getJourneyStats: (params = {}) => 
    api.get('/analytics/journeys', { params }),
};

// Health check
export const healthAPI = {
  check: () => api.get('/health'),
};

export default api;
