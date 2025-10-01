import React, { useState } from 'react';
import { Search, Filter } from 'lucide-react';
import ConversationItem from './ConversationItem';
import { cn, debounce } from '../../utils/helpers';

export default function ConversationList({ 
  conversations, 
  selectedConversation, 
  onConversationSelect, 
  loading 
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterChannel, setFilterChannel] = useState('all');
  const [showUnreadOnly, setShowUnreadOnly] = useState(false);

  // Debounced search function
  const debouncedSearch = debounce((query) => {
    // In a real app, this would trigger an API call
    console.log('Search conversations:', query);
  }, 300);

  const handleSearchChange = (e) => {
    const query = e.target.value;
    setSearchQuery(query);
    debouncedSearch(query);
  };

  // Filter conversations based on search and filters
  const filteredConversations = conversations.filter(conversation => {
    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      const matchesCustomer = conversation.customer_name?.toLowerCase().includes(query) ||
                             conversation.customer_email?.toLowerCase().includes(query);
      const matchesContent = conversation.last_message_content?.toLowerCase().includes(query);
      
      if (!matchesCustomer && !matchesContent) {
        return false;
      }
    }

    // Channel filter
    if (filterChannel !== 'all' && conversation.channel !== filterChannel) {
      return false;
    }

    // Unread filter
    if (showUnreadOnly && (!conversation.unread_count || conversation.unread_count === 0)) {
      return false;
    }

    return true;
  });

  // Sort conversations by last message time
  const sortedConversations = [...filteredConversations].sort((a, b) => {
    const timeA = new Date(a.last_message_time || a.created_at);
    const timeB = new Date(b.last_message_time || b.created_at);
    return timeB - timeA;
  });

  if (loading && conversations.length === 0) {
    return (
      <div className="flex flex-col h-full">
        {/* Search and filters skeleton */}
        <div className="p-4 space-y-3 border-b border-gray-200">
          <div className="h-10 bg-gray-200 rounded-lg animate-pulse"></div>
          <div className="flex space-x-2">
            <div className="h-8 bg-gray-200 rounded w-20 animate-pulse"></div>
            <div className="h-8 bg-gray-200 rounded w-24 animate-pulse"></div>
          </div>
        </div>
        
        {/* Conversation items skeleton */}
        <div className="flex-1 overflow-y-auto">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="p-4 border-b border-gray-100 animate-pulse">
              <div className="flex items-start space-x-3">
                <div className="w-10 h-10 bg-gray-200 rounded-full"></div>
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                  <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                  <div className="h-3 bg-gray-200 rounded w-full"></div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Search and Filters */}
      <div className="p-4 space-y-3 border-b border-gray-200 bg-white">
        {/* Search */}
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-gray-400" />
          </div>
          <input
            type="text"
            placeholder="Search conversations..."
            value={searchQuery}
            onChange={handleSearchChange}
            className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
          />
        </div>

        {/* Filters */}
        <div className="flex items-center space-x-2">
          <select
            value={filterChannel}
            onChange={(e) => setFilterChannel(e.target.value)}
            className="text-xs px-2 py-1 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-primary-500"
          >
            <option value="all">All Channels</option>
            <option value="whatsapp">WhatsApp</option>
            <option value="email">Email</option>
            <option value="sms">SMS</option>
            <option value="web_chat">Web Chat</option>
          </select>

          <button
            onClick={() => setShowUnreadOnly(!showUnreadOnly)}
            className={cn(
              "text-xs px-3 py-1 rounded-full border transition-colors",
              showUnreadOnly
                ? "bg-primary-100 text-primary-700 border-primary-300"
                : "bg-gray-100 text-gray-600 border-gray-300 hover:bg-gray-200"
            )}
          >
            <Filter className="h-3 w-3 inline mr-1" />
            Unread Only
          </button>
        </div>

        {/* Results count */}
        <div className="text-xs text-gray-500">
          {filteredConversations.length} of {conversations.length} conversations
        </div>
      </div>

      {/* Conversation List */}
      <div className="flex-1 overflow-y-auto scrollbar-thin">
        {sortedConversations.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full p-8 text-center">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
              <Search className="h-8 w-8 text-gray-400" />
            </div>
            <h3 className="text-sm font-medium text-gray-900 mb-2">
              {searchQuery || filterChannel !== 'all' || showUnreadOnly
                ? 'No conversations found'
                : 'No conversations yet'
              }
            </h3>
            <p className="text-xs text-gray-500 max-w-sm">
              {searchQuery || filterChannel !== 'all' || showUnreadOnly
                ? 'Try adjusting your search or filters to find what you\'re looking for.'
                : 'New conversations will appear here when customers start messaging.'
              }
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {sortedConversations.map((conversation) => (
              <ConversationItem
                key={conversation.id}
                conversation={conversation}
                isSelected={selectedConversation?.id === conversation.id}
                onClick={() => onConversationSelect(conversation)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Load more button (if pagination is needed) */}
      {conversations.length > 0 && (
        <div className="p-4 border-t border-gray-200 bg-white">
          <button
            className="w-full text-sm text-primary-600 hover:text-primary-700 font-medium"
            onClick={() => {
              // Load more conversations
              console.log('Load more conversations');
            }}
          >
            Load More Conversations
          </button>
        </div>
      )}
    </div>
  );
}
