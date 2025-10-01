import React from 'react';
import { 
  Check, 
  CheckCheck, 
  Clock, 
  AlertCircle,
  Bot
} from 'lucide-react';
import { 
  cn, 
  formatMessageTime, 
  getMessageStyles 
} from '../../utils/helpers';

export default function MessageItem({ message, isGrouped, isLastInGroup }) {
  const styles = getMessageStyles(message.direction, message.sender_type);
  
  const getStatusIcon = () => {
    if (message.direction === 'inbound') return null;
    
    switch (message.status) {
      case 'pending':
        return <Clock className="h-3 w-3 text-gray-400" />;
      case 'delivered':
        return <Check className="h-3 w-3 text-gray-400" />;
      case 'read':
        return <CheckCheck className="h-3 w-3 text-blue-500" />;
      case 'failed':
        return <AlertCircle className="h-3 w-3 text-red-500" />;
      default:
        return null;
    }
  };

  const getSenderLabel = () => {
    if (message.sender_type === 'system') {
      return 'System';
    } else if (message.sender_type === 'agent') {
      return 'You';
    } else {
      return 'Customer';
    }
  };

  const isSystemMessage = message.sender_type === 'system';

  if (isSystemMessage) {
    return (
      <div className="flex justify-center my-4">
        <div className="bg-gray-100 text-gray-600 text-xs px-3 py-2 rounded-full flex items-center space-x-2 max-w-md">
          <Bot className="h-3 w-3" />
          <span>{message.content}</span>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("flex", styles.container)}>
      <div className="max-w-xs lg:max-w-md xl:max-w-lg">
        {/* Sender label (only for first message in group) */}
        {!isGrouped && message.direction === 'inbound' && (
          <div className="text-xs text-gray-500 mb-1 px-1">
            {getSenderLabel()}
          </div>
        )}

        {/* Message bubble */}
        <div className={cn(
          "px-4 py-2 break-words",
          styles.bubble,
          isGrouped && message.direction === 'outbound' && "rounded-tr-md",
          isGrouped && message.direction === 'inbound' && "rounded-tl-md",
          !isLastInGroup && message.direction === 'outbound' && "rounded-br-md",
          !isLastInGroup && message.direction === 'inbound' && "rounded-bl-md"
        )}>
          {/* Message content */}
          <div className="whitespace-pre-wrap">
            {message.content}
          </div>

          {/* Message metadata */}
          <div className={cn(
            "flex items-center justify-end space-x-1 mt-1",
            message.direction === 'outbound' ? "text-white/70" : "text-gray-500"
          )}>
            <span className="text-xs">
              {formatMessageTime(message.timestamp)}
            </span>
            {getStatusIcon()}
          </div>
        </div>

        {/* Delivery status text (for failed messages) */}
        {message.status === 'failed' && message.direction === 'outbound' && (
          <div className="text-xs text-red-500 mt-1 px-1 flex items-center space-x-1">
            <AlertCircle className="h-3 w-3" />
            <span>Failed to send</span>
          </div>
        )}
      </div>
    </div>
  );
}
