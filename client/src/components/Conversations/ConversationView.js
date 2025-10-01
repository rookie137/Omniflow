import React, { useState, useRef, useEffect } from 'react';
import { 
  ArrowLeft, 
  Phone, 
  Video, 
  MoreVertical,
  Send,
  Paperclip,
  Smile,
  Info
} from 'lucide-react';
import { useConversation } from '../../contexts/ConversationContext';
import { useWebSocket } from '../../contexts/WebSocketContext';
import MessageList from './MessageList';
import CustomerInfo from './CustomerInfo';
import { 
  cn, 
  getChannelInfo, 
  getInitials, 
  getAvatarColor,
  formatPhoneNumber 
} from '../../utils/helpers';
import toast from 'react-hot-toast';

export default function ConversationView({ conversation, onBack }) {
  const [message, setMessage] = useState('');
  const [selectedChannel, setSelectedChannel] = useState(conversation?.channel || 'whatsapp');
  const [showCustomerInfo, setShowCustomerInfo] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [sending, setSending] = useState(false);
  
  const messageInputRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  
  const { sendMessage, messages, loading } = useConversation();
  const { sendTyping } = useWebSocket();

  // Available channels for this customer
  const availableChannels = [
    conversation?.channel,
    ...(conversation?.customer_email ? ['email'] : []),
    ...(conversation?.customer_phone ? ['whatsapp', 'sms'] : []),
    'web_chat'
  ].filter((channel, index, arr) => channel && arr.indexOf(channel) === index);

  // Handle message send
  const handleSendMessage = async (e) => {
    e.preventDefault();
    
    if (!message.trim() || sending) return;

    const messageContent = message.trim();
    setMessage('');
    setSending(true);

    try {
      await sendMessage(conversation.id, messageContent, selectedChannel);
      
      // Focus back on input
      messageInputRef.current?.focus();
    } catch (error) {
      console.error('Error sending message:', error);
      toast.error('Failed to send message');
      // Restore message on error
      setMessage(messageContent);
    } finally {
      setSending(false);
    }
  };

  // Handle typing indicator
  const handleTypingStart = () => {
    if (!isTyping) {
      setIsTyping(true);
      sendTyping(conversation.id, true);
    }

    // Clear existing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // Set new timeout to stop typing indicator
    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
      sendTyping(conversation.id, false);
    }, 2000);
  };

  // Handle input change
  const handleInputChange = (e) => {
    setMessage(e.target.value);
    handleTypingStart();
  };

  // Cleanup typing timeout
  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, []);

  // Focus input when conversation changes
  useEffect(() => {
    if (conversation && messageInputRef.current) {
      messageInputRef.current.focus();
    }
  }, [conversation?.id]);

  if (!conversation) {
    return null;
  }

  const customerName = conversation.customer_name || 'Unknown Customer';
  const channelInfo = getChannelInfo(conversation.channel);

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-white">
        <div className="flex items-center space-x-3">
          {/* Back button (mobile) */}
          <button
            onClick={onBack}
            className="md:hidden p-2 text-gray-400 hover:text-gray-600 rounded-lg"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>

          {/* Customer avatar */}
          <div className="relative">
            <div className={cn(
              "w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-medium",
              getAvatarColor(customerName)
            )}>
              {getInitials(customerName)}
            </div>
            
            {/* Channel indicator */}
            <div className={cn(
              "absolute -bottom-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center border-2 border-white",
              channelInfo.bgColor
            )}>
              <span className="text-xs">{channelInfo.icon}</span>
            </div>
          </div>

          {/* Customer info */}
          <div className="flex-1 min-w-0">
            <h2 className="text-lg font-semibold text-gray-900 truncate">
              {customerName}
            </h2>
            <div className="flex items-center space-x-2 text-sm text-gray-500">
              <span className={channelInfo.color}>
                {channelInfo.name}
              </span>
              {conversation.customer_email && (
                <>
                  <span>•</span>
                  <span className="truncate">{conversation.customer_email}</span>
                </>
              )}
              {conversation.customer_phone && (
                <>
                  <span>•</span>
                  <span>{formatPhoneNumber(conversation.customer_phone)}</span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center space-x-2">
          {conversation.customer_phone && (
            <>
              <button className="p-2 text-gray-400 hover:text-gray-600 rounded-lg">
                <Phone className="h-5 w-5" />
              </button>
              <button className="p-2 text-gray-400 hover:text-gray-600 rounded-lg">
                <Video className="h-5 w-5" />
              </button>
            </>
          )}
          
          <button
            onClick={() => setShowCustomerInfo(!showCustomerInfo)}
            className={cn(
              "p-2 rounded-lg transition-colors",
              showCustomerInfo 
                ? "text-primary-600 bg-primary-50" 
                : "text-gray-400 hover:text-gray-600"
            )}
          >
            <Info className="h-5 w-5" />
          </button>
          
          <button className="p-2 text-gray-400 hover:text-gray-600 rounded-lg">
            <MoreVertical className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Main content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Messages */}
        <div className="flex-1 flex flex-col">
          {/* Message list */}
          <div className="flex-1 overflow-hidden">
            <MessageList 
              messages={messages} 
              loading={loading}
              conversationId={conversation.id}
            />
          </div>

          {/* Message input */}
          <div className="border-t border-gray-200 bg-white p-4">
            {/* Channel selector */}
            {availableChannels.length > 1 && (
              <div className="mb-3">
                <div className="flex items-center space-x-2">
                  <span className="text-xs font-medium text-gray-500">Send via:</span>
                  <div className="flex space-x-1">
                    {availableChannels.map((channel) => {
                      const info = getChannelInfo(channel);
                      return (
                        <button
                          key={channel}
                          onClick={() => setSelectedChannel(channel)}
                          className={cn(
                            "px-3 py-1 text-xs rounded-full border transition-colors",
                            selectedChannel === channel
                              ? `${info.color} ${info.bgColor} border-current`
                              : "text-gray-600 bg-gray-100 border-gray-300 hover:bg-gray-200"
                          )}
                        >
                          <span className="mr-1">{info.icon}</span>
                          {info.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Input form */}
            <form onSubmit={handleSendMessage} className="flex items-end space-x-3">
              <div className="flex-1">
                <div className="relative">
                  <textarea
                    ref={messageInputRef}
                    value={message}
                    onChange={handleInputChange}
                    placeholder={`Type a message to send via ${getChannelInfo(selectedChannel).name}...`}
                    rows={1}
                    className="block w-full px-4 py-3 pr-12 border border-gray-300 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                    style={{ minHeight: '44px', maxHeight: '120px' }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSendMessage(e);
                      }
                    }}
                  />
                  
                  {/* Input actions */}
                  <div className="absolute right-2 bottom-2 flex items-center space-x-1">
                    <button
                      type="button"
                      className="p-1 text-gray-400 hover:text-gray-600 rounded"
                    >
                      <Paperclip className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      className="p-1 text-gray-400 hover:text-gray-600 rounded"
                    >
                      <Smile className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Send button */}
              <button
                type="submit"
                disabled={!message.trim() || sending}
                className={cn(
                  "p-3 rounded-lg transition-colors",
                  message.trim() && !sending
                    ? "bg-primary-600 text-white hover:bg-primary-700"
                    : "bg-gray-100 text-gray-400 cursor-not-allowed"
                )}
              >
                <Send className="h-5 w-5" />
              </button>
            </form>

            {/* Typing indicator */}
            {isTyping && (
              <div className="mt-2 text-xs text-gray-500">
                Typing...
              </div>
            )}
          </div>
        </div>

        {/* Customer info sidebar */}
        {showCustomerInfo && (
          <div className="w-80 border-l border-gray-200 bg-gray-50">
            <CustomerInfo 
              conversation={conversation}
              onClose={() => setShowCustomerInfo(false)}
            />
          </div>
        )}
      </div>
    </div>
  );
}
