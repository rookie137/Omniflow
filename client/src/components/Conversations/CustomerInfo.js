import React, { useState, useEffect } from 'react';
import { 
  X, 
  Mail, 
  Phone, 
  Calendar, 
  MapPin, 
  Tag,
  ExternalLink,
  Edit3,
  MessageSquare
} from 'lucide-react';
import { customerAPI } from '../../services/api';
import { 
  formatDate, 
  formatPhoneNumber, 
  getInitials, 
  getAvatarColor,
  getChannelInfo 
} from '../../utils/helpers';

export default function CustomerInfo({ conversation, onClose }) {
  const [customerDetails, setCustomerDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    loadCustomerDetails();
  }, [conversation.customer_id]);

  const loadCustomerDetails = async () => {
    try {
      setLoading(true);
      const response = await customerAPI.getCustomer(conversation.customer_id);
      setCustomerDetails(response.data);
    } catch (error) {
      console.error('Error loading customer details:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="h-full flex flex-col">
        <div className="p-4 border-b border-gray-200 flex items-center justify-between">
          <div className="h-6 bg-gray-200 rounded w-24 animate-pulse"></div>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded">
            <X className="h-5 w-5 text-gray-500" />
          </button>
        </div>
        <div className="flex-1 p-4 space-y-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="animate-pulse">
              <div className="h-4 bg-gray-200 rounded w-20 mb-2"></div>
              <div className="h-6 bg-gray-200 rounded"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const customer = customerDetails || {};
  const customerName = customer.name || 'Unknown Customer';

  return (
    <div className="h-full flex flex-col bg-white">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900">Customer Info</h3>
        <button
          onClick={onClose}
          className="p-1 hover:bg-gray-100 rounded transition-colors"
        >
          <X className="h-5 w-5 text-gray-500" />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {/* Customer Profile */}
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center space-x-4 mb-4">
            <div className={`w-16 h-16 rounded-full flex items-center justify-center text-white text-xl font-medium ${getAvatarColor(customerName)}`}>
              {getInitials(customerName)}
            </div>
            <div className="flex-1">
              <h2 className="text-xl font-semibold text-gray-900">{customerName}</h2>
              <p className="text-sm text-gray-500">
                Customer since {formatDate(customer.created_at, 'MMM yyyy')}
              </p>
            </div>
            <button
              onClick={() => setEditing(!editing)}
              className="p-2 text-gray-400 hover:text-gray-600 rounded-lg"
            >
              <Edit3 className="h-4 w-4" />
            </button>
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div className="text-center p-3 bg-gray-50 rounded-lg">
              <div className="text-2xl font-bold text-gray-900">
                {customer.conversation_count || 0}
              </div>
              <div className="text-xs text-gray-500">Conversations</div>
            </div>
            <div className="text-center p-3 bg-gray-50 rounded-lg">
              <div className="text-2xl font-bold text-gray-900">
                {customer.total_messages || 0}
              </div>
              <div className="text-xs text-gray-500">Messages</div>
            </div>
          </div>
        </div>

        {/* Contact Information */}
        <div className="p-6 border-b border-gray-200">
          <h3 className="text-sm font-semibold text-gray-900 mb-4">Contact Information</h3>
          <div className="space-y-3">
            {customer.email && (
              <div className="flex items-center space-x-3">
                <Mail className="h-4 w-4 text-gray-400" />
                <div className="flex-1">
                  <div className="text-sm text-gray-900">{customer.email}</div>
                  <div className="text-xs text-gray-500">Email</div>
                </div>
                <a
                  href={`mailto:${customer.email}`}
                  className="p-1 text-gray-400 hover:text-gray-600"
                >
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            )}

            {customer.phone_number && (
              <div className="flex items-center space-x-3">
                <Phone className="h-4 w-4 text-gray-400" />
                <div className="flex-1">
                  <div className="text-sm text-gray-900">
                    {formatPhoneNumber(customer.phone_number)}
                  </div>
                  <div className="text-xs text-gray-500">Phone</div>
                </div>
                <a
                  href={`tel:${customer.phone_number}`}
                  className="p-1 text-gray-400 hover:text-gray-600"
                >
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            )}

            {customer.shopify_customer_id && (
              <div className="flex items-center space-x-3">
                <Tag className="h-4 w-4 text-gray-400" />
                <div className="flex-1">
                  <div className="text-sm text-gray-900">#{customer.shopify_customer_id}</div>
                  <div className="text-xs text-gray-500">Shopify Customer ID</div>
                </div>
              </div>
            )}

            <div className="flex items-center space-x-3">
              <Calendar className="h-4 w-4 text-gray-400" />
              <div className="flex-1">
                <div className="text-sm text-gray-900">
                  {formatDate(customer.created_at)}
                </div>
                <div className="text-xs text-gray-500">Customer since</div>
              </div>
            </div>
          </div>
        </div>

        {/* Conversation History */}
        {customer.conversations && customer.conversations.length > 0 && (
          <div className="p-6 border-b border-gray-200">
            <h3 className="text-sm font-semibold text-gray-900 mb-4">
              Recent Conversations ({customer.conversations.length})
            </h3>
            <div className="space-y-3">
              {customer.conversations.slice(0, 5).map((conv) => {
                const channelInfo = getChannelInfo(conv.channel);
                return (
                  <div key={conv.id} className="flex items-center space-x-3 p-2 hover:bg-gray-50 rounded-lg">
                    <div className={`w-8 h-8 ${channelInfo.bgColor} rounded-full flex items-center justify-center`}>
                      <span className="text-xs">{channelInfo.icon}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-gray-900">
                        {channelInfo.name}
                      </div>
                      <div className="text-xs text-gray-500 truncate">
                        {conv.last_message_content || 'No messages yet'}
                      </div>
                    </div>
                    <div className="text-xs text-gray-400">
                      {formatDate(conv.last_message_time || conv.created_at, 'MMM d')}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Activity Timeline */}
        <div className="p-6">
          <h3 className="text-sm font-semibold text-gray-900 mb-4">Recent Activity</h3>
          <div className="space-y-3">
            <div className="flex items-start space-x-3">
              <div className="w-2 h-2 bg-green-400 rounded-full mt-2"></div>
              <div className="flex-1">
                <div className="text-sm text-gray-900">
                  Started conversation via {getChannelInfo(conversation.channel).name}
                </div>
                <div className="text-xs text-gray-500">
                  {formatDate(conversation.created_at)}
                </div>
              </div>
            </div>

            {customer.created_at && (
              <div className="flex items-start space-x-3">
                <div className="w-2 h-2 bg-blue-400 rounded-full mt-2"></div>
                <div className="flex-1">
                  <div className="text-sm text-gray-900">Customer account created</div>
                  <div className="text-xs text-gray-500">
                    {formatDate(customer.created_at)}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="p-4 border-t border-gray-200 bg-gray-50">
        <div className="space-y-2">
          <button className="w-full flex items-center justify-center space-x-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors">
            <MessageSquare className="h-4 w-4" />
            <span>Start New Conversation</span>
          </button>
          
          {customer.shopify_customer_id && (
            <button className="w-full flex items-center justify-center space-x-2 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors">
              <ExternalLink className="h-4 w-4" />
              <span>View in Shopify</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
