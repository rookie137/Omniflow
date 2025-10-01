const twilio = require('twilio');
const logger = require('../config/logger');

class TwilioService {
  constructor() {
    this.client = null;
    this.phoneNumber = process.env.TWILIO_PHONE_NUMBER;
    this.demoMode = process.env.DEMO_MODE === 'true';
    this.mockExternalApis = process.env.MOCK_EXTERNAL_APIS === 'true';
    this.initialize();
  }

  initialize() {
    try {
      const accountSid = process.env.TWILIO_ACCOUNT_SID;
      const authToken = process.env.TWILIO_AUTH_TOKEN;

      if (!accountSid || !authToken) {
        logger.warn('Twilio credentials not configured - WhatsApp and SMS services will be unavailable');
        return;
      }

      if (!this.phoneNumber) {
        logger.warn('Twilio phone number not configured - WhatsApp and SMS services will be unavailable');
        return;
      }

      if (this.demoMode || this.mockExternalApis) {
        logger.info('Twilio service initialized in DEMO MODE - API calls will be mocked');
        return;
      }

      this.client = twilio(accountSid, authToken);
      logger.info('Twilio service initialized successfully');
    } catch (error) {
      logger.error('Failed to initialize Twilio service:', error);
    }
  }

  /**
   * Send WhatsApp message
   * @param {string} to - Recipient phone number (with country code)
   * @param {string} message - Message content
   * @param {object} options - Additional options
   * @returns {Promise<object>} - Twilio message object
   */
  async sendWhatsAppMessage(to, message, options = {}) {
    try {
      // Return mock response in demo mode
      if (this.demoMode || this.mockExternalApis) {
        return this.createMockMessageResponse(to, message, 'whatsapp');
      }

      if (!this.client) {
        throw new Error('Twilio client not initialized');
      }

      // Ensure phone number format
      const formattedTo = this.formatPhoneNumber(to);
      const fromNumber = `whatsapp:${this.phoneNumber}`;
      const toNumber = `whatsapp:${formattedTo}`;

      logger.info('Sending WhatsApp message', {
        to: formattedTo,
        messageLength: message.length,
        from: this.phoneNumber
      });

      const messageOptions = {
        body: message,
        from: fromNumber,
        to: toNumber,
        ...options
      };

      const result = await this.client.messages.create(messageOptions);

      logger.info('WhatsApp message sent successfully', {
        messageSid: result.sid,
        to: formattedTo,
        status: result.status
      });

      return result;
    } catch (error) {
      logger.error('Failed to send WhatsApp message:', {
        error: error.message,
        to,
        code: error.code,
        moreInfo: error.moreInfo
      });
      throw error;
    }
  }

  /**
   * Send SMS message
   * @param {string} to - Recipient phone number (with country code)
   * @param {string} message - Message content
   * @param {object} options - Additional options
   * @returns {Promise<object>} - Twilio message object
   */
  async sendSMS(to, message, options = {}) {
    try {
      // Return mock response in demo mode
      if (this.demoMode || this.mockExternalApis) {
        return this.createMockMessageResponse(to, message, 'sms');
      }

      if (!this.client) {
        throw new Error('Twilio client not initialized');
      }

      const formattedTo = this.formatPhoneNumber(to);

      logger.info('Sending SMS message', {
        to: formattedTo,
        messageLength: message.length,
        from: this.phoneNumber
      });

      const messageOptions = {
        body: message,
        from: this.phoneNumber,
        to: formattedTo,
        ...options
      };

      const result = await this.client.messages.create(messageOptions);

      logger.info('SMS message sent successfully', {
        messageSid: result.sid,
        to: formattedTo,
        status: result.status
      });

      return result;
    } catch (error) {
      logger.error('Failed to send SMS message:', {
        error: error.message,
        to,
        code: error.code,
        moreInfo: error.moreInfo
      });
      throw error;
    }
  }

  /**
   * Send WhatsApp message with media
   * @param {string} to - Recipient phone number
   * @param {string} message - Message content
   * @param {string} mediaUrl - URL of media to send
   * @param {object} options - Additional options
   * @returns {Promise<object>} - Twilio message object
   */
  async sendWhatsAppMessageWithMedia(to, message, mediaUrl, options = {}) {
    try {
      if (!this.client) {
        throw new Error('Twilio client not initialized');
      }

      const formattedTo = this.formatPhoneNumber(to);
      const fromNumber = `whatsapp:${this.phoneNumber}`;
      const toNumber = `whatsapp:${formattedTo}`;

      logger.info('Sending WhatsApp message with media', {
        to: formattedTo,
        messageLength: message.length,
        mediaUrl,
        from: this.phoneNumber
      });

      const messageOptions = {
        body: message,
        from: fromNumber,
        to: toNumber,
        mediaUrl: [mediaUrl],
        ...options
      };

      const result = await this.client.messages.create(messageOptions);

      logger.info('WhatsApp message with media sent successfully', {
        messageSid: result.sid,
        to: formattedTo,
        status: result.status
      });

      return result;
    } catch (error) {
      logger.error('Failed to send WhatsApp message with media:', {
        error: error.message,
        to,
        mediaUrl,
        code: error.code,
        moreInfo: error.moreInfo
      });
      throw error;
    }
  }

  /**
   * Get message status
   * @param {string} messageSid - Twilio message SID
   * @returns {Promise<object>} - Message status object
   */
  async getMessageStatus(messageSid) {
    try {
      if (!this.client) {
        throw new Error('Twilio client not initialized');
      }

      const message = await this.client.messages(messageSid).fetch();

      logger.debug('Message status retrieved', {
        messageSid,
        status: message.status,
        errorCode: message.errorCode,
        errorMessage: message.errorMessage
      });

      return {
        sid: message.sid,
        status: message.status,
        errorCode: message.errorCode,
        errorMessage: message.errorMessage,
        dateCreated: message.dateCreated,
        dateUpdated: message.dateUpdated,
        dateSent: message.dateSent,
        price: message.price,
        priceUnit: message.priceUnit
      };
    } catch (error) {
      logger.error('Failed to get message status:', {
        error: error.message,
        messageSid,
        code: error.code
      });
      throw error;
    }
  }

  /**
   * List recent messages
   * @param {object} options - Query options
   * @returns {Promise<array>} - Array of message objects
   */
  async listMessages(options = {}) {
    try {
      if (!this.client) {
        throw new Error('Twilio client not initialized');
      }

      const queryOptions = {
        limit: options.limit || 20,
        ...options
      };

      const messages = await this.client.messages.list(queryOptions);

      logger.debug('Messages listed', {
        count: messages.length,
        options: queryOptions
      });

      return messages.map(message => ({
        sid: message.sid,
        from: message.from,
        to: message.to,
        body: message.body,
        status: message.status,
        direction: message.direction,
        dateCreated: message.dateCreated,
        dateSent: message.dateSent,
        price: message.price,
        errorCode: message.errorCode,
        errorMessage: message.errorMessage
      }));
    } catch (error) {
      logger.error('Failed to list messages:', {
        error: error.message,
        code: error.code
      });
      throw error;
    }
  }

  /**
   * Format phone number to E.164 format
   * @param {string} phoneNumber - Phone number to format
   * @returns {string} - Formatted phone number
   */
  formatPhoneNumber(phoneNumber) {
    // Remove all non-digit characters
    let cleaned = phoneNumber.replace(/\D/g, '');

    // Add country code if not present (assuming US +1 for demo)
    if (!cleaned.startsWith('1') && cleaned.length === 10) {
      cleaned = '1' + cleaned;
    }

    // Add + prefix
    if (!cleaned.startsWith('+')) {
      cleaned = '+' + cleaned;
    }

    return cleaned;
  }

  /**
   * Validate phone number format
   * @param {string} phoneNumber - Phone number to validate
   * @returns {boolean} - Whether phone number is valid
   */
  isValidPhoneNumber(phoneNumber) {
    const formatted = this.formatPhoneNumber(phoneNumber);
    // Basic validation for E.164 format
    return /^\+[1-9]\d{1,14}$/.test(formatted);
  }

  /**
   * Check if Twilio service is available
   * @returns {boolean} - Whether service is available
   */
  isAvailable() {
    return this.client !== null && this.phoneNumber !== null || this.demoMode || this.mockExternalApis;
  }

  /**
   * Get service status
   * @returns {object} - Service status information
   */
  getStatus() {
    return {
      available: this.isAvailable(),
      phoneNumber: this.phoneNumber,
      accountSid: process.env.TWILIO_ACCOUNT_SID ? 
        process.env.TWILIO_ACCOUNT_SID.substring(0, 8) + '...' : null
    };
  }

  /**
   * Test connection to Twilio
   * @returns {Promise<boolean>} - Whether connection test passed
   */
  async testConnection() {
    try {
      if (!this.client) {
        return false;
      }

      // Try to fetch account information
      const account = await this.client.api.accounts(process.env.TWILIO_ACCOUNT_SID).fetch();
      
      logger.info('Twilio connection test successful', {
        accountSid: account.sid,
        status: account.status
      });

      return account.status === 'active';
    } catch (error) {
      logger.error('Twilio connection test failed:', error);
      return false;
    }
  }

  /**
   * Create mock message response for demo mode
   * @param {string} to - Recipient phone number
   * @param {string} message - Message content
   * @param {string} channel - Channel type (whatsapp, sms)
   * @returns {object} - Mock Twilio message response
   */
  createMockMessageResponse(to, message, channel) {
    const mockSid = `SM${Math.random().toString(36).substring(2, 15)}${Date.now().toString(36)}`;
    const formattedTo = this.formatPhoneNumber(to);
    
    logger.info(`[DEMO MODE] Mock ${channel.toUpperCase()} message sent`, {
      to: formattedTo,
      messageLength: message.length,
      from: this.phoneNumber,
      mockSid
    });

    return {
      sid: mockSid,
      status: 'queued',
      to: channel === 'whatsapp' ? `whatsapp:${formattedTo}` : formattedTo,
      from: channel === 'whatsapp' ? `whatsapp:${this.phoneNumber}` : this.phoneNumber,
      body: message,
      direction: 'outbound-api',
      dateCreated: new Date(),
      dateUpdated: new Date(),
      dateSent: null,
      price: null,
      priceUnit: 'USD',
      errorCode: null,
      errorMessage: null,
      uri: `/2010-04-01/Accounts/mock_account/Messages/${mockSid}.json`
    };
  }
}

module.exports = new TwilioService();
