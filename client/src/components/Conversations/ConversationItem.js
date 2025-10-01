import React from 'react';
import { 
  MessageCircle, 
  Mail, 
  Phone, 
  Monitor,
  Clock,
  CheckCircle2
} from 'lucide-react';
import { 
  cn, 
  formatConversationTime, 
  truncateText, 
  getInitials, 
  getAvatarColor 
} from '../../utils/helpers';

export default function ConversationItem({ conversation, isSelected, onClick }) {
  const getChannelIcon = (channel) => {
    switch (channel) {
      case 'whatsapp':
        return <MessageCircle className="h-4 w-4 text-green-600" />;
      case 'email':
        return <Mail className="h-4 w-4 text-blue-600" />;
      case 'sms':
        return <Phone className="h-4 w-4 text-purple-600" />;
      case 'web_chat':
        return <Monitor className="h-4 w-4 text-indigo-600" />;
      default:
        return <MessageCircle className="h-4 w-4 text-gray-600" />;
    }
  };

  const getMessageStatusIcon = (direction, status) => {
    if (direction === 'outbound') {
      switch (status) {
        case 'delivered':
          return <CheckCircle2 className="h-3 w-3 text-green-500" />;
        case 'pending':
          return <Clock className="h-3 w-3 text-yellow-500" />;
        case 'failed':
          return <Clock className="h-3 w-3 text-red-500" />;
        default:
          return null;
      }
    }
    return null;
  };

  const customerName = conversation.customer_name || 'Unknown Customer';
  const lastMessageTime = conversation.last_message_time || conversation.created_at;
  const unreadCount = conversation.unread_count || 0;
  const hasUnread = unreadCount > 0;

  return (
    <div
      onClick={onClick}
      className={cn(
        "p-4 cursor-pointer transition-colors duration-200 hover:bg-gray-50",
        isSelected && "bg-primary-50 border-r-2 border-primary-600",
        hasUnread && !isSelected && "bg-blue-50"
      )}
    >
      <div className="flex items-start space-x-3">
        {/* Avatar */}
        <div className="flex-shrink-0 relative">
          <div className={cn(
            "w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-medium",
            getAvatarColor(customerName)
          )}>
            {getInitials(customerName)}
          </div>
          
          {/* Channel indicator */}
          <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-white rounded-full flex items-center justify-center border border-gray-200">
            {getChannelIcon(conversation.channel)}
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          {/* Header */}
          <div className="flex items-center justify-between mb-1">
            <h3 className={cn(
              "text-sm font-medium truncate",
              hasUnread ? "text-gray-900" : "text-gray-700"
            )}>
              {customerName}
            </h3>
            
            <div className="flex items-center space-x-2 flex-shrink-0 ml-2">
              {/* Unread count */}
              {hasUnread && (
                <span className="inline-flex items-center justify-center w-5 h-5 text-xs font-medium text-white bg-primary-600 rounded-full">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
              
              {/* Time */}
              <span className="text-xs text-gray-500">
                {formatConversationTime(lastMessageTime)}
              </span>
            </div>
          </div>

          {/* Customer info */}
          {conversation.customer_email && (
            <p className="text-xs text-gray-500 mb-1 truncate">
              {conversation.customer_email}
            </p>
          )}

          {/* Last message */}
          {conversation.last_message_content && (
            <div className="flex items-start space-x-1">
              <div className="flex-1 min-w-0">
                <p className={cn(
                  "text-sm truncate",
                  hasUnread ? "text-gray-900 font-medium" : "text-gray-600"
                )}>
                  {conversation.last_message_direction === 'outbound' && (
                    <span className="text-gray-400 mr-1">You:</span>
                  )}
                  {truncateText(conversation.last_message_content, 60)}
                </p>
              </div>
              
              {/* Message status */}
              {conversation.last_message_direction === 'outbound' && (
                <div className="flex-shrink-0 mt-0.5">
                  {getMessageStatusIcon(
                    conversation.last_message_direction, 
                    conversation.last_message_status
                  )}
                </div>
              )}
            </div>
          )}

          {/* Conversation stats */}
          <div className="flex items-center justify-between mt-2">
            <div className="flex items-center space-x-3 text-xs text-gray-500">
              <span>{conversation.message_count || 0} messages</span>
              {conversation.customer_phone && (
                <span className="truncate max-w-24">
                  {conversation.customer_phone}
                </span>
              )}
            </div>
            
            {/* Online status indicator (if available) */}
            {conversation.customer_online_status && (
              <div className="flex items-center space-x-1">
                <div className={cn(
                  "w-2 h-2 rounded-full",
                  conversation.customer_online_status === 'online' 
                    ? "bg-green-400" 
                    : "bg-gray-300"
                )} />
                <span className="text-xs text-gray-500">
                  {conversation.customer_online_status}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Typing indicator */}
      {conversation.is_typing && (
        <div className="mt-2 ml-13">
          <div className="flex items-center space-x-1 text-xs text-gray-500">
            <div className="typing-indicator">
              <span style={{'--i': 0}} />
              <span style={{'--i': 1}} />
              <span style={{'--i': 2}} />
            </div>
            <span className="ml-2">Customer is typing...</span>
          </div>
        </div>
      )}
    </div>
  );
}
