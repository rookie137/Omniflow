import React, { useState, useEffect } from 'react';
import { Search, Plus, Mail, Phone, MessageSquare, Filter } from 'lucide-react';
import { customerAPI } from '../services/api';
import { 
  formatDate, 
  formatPhoneNumber, 
  getInitials, 
  getAvatarColor,
  debounce 
} from '../utils/helpers';
import toast from 'react-hot-toast';

export default function Customers() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState({
    has_conversations: false,
    shopify_only: false
  });
  const [selectedCustomer, setSelectedCustomer] = useState(null);

  useEffect(() => {
    loadCustomers();
  }, [filters]);

  const loadCustomers = async () => {
    try {
      setLoading(true);
      const params = {
        ...filters,
        search: searchQuery || undefined
      };
      const response = await customerAPI.getCustomers(params);
      setCustomers(response.data || []);
    } catch (error) {
      console.error('Error loading customers:', error);
      toast.error('Failed to load customers');
    } finally {
      setLoading(false);
    }
  };

  // Debounced search
  const debouncedSearch = debounce(() => {
    loadCustomers();
  }, 300);

  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
    debouncedSearch();
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({
      ...prev,
      [key]: value
    }));
  };

  if (loading && customers.length === 0) {
    return (
      <div className="p-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-48 mb-6"></div>
          <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
            <div className="p-4 border-b border-gray-200">
              <div className="h-10 bg-gray-200 rounded"></div>
            </div>
            <div className="divide-y divide-gray-200">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="p-4 flex items-center space-x-4">
                  <div className="w-10 h-10 bg-gray-200 rounded-full"></div>
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-gray-200 rounded w-48"></div>
                    <div className="h-3 bg-gray-200 rounded w-32"></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Customers</h1>
          <p className="text-gray-600 mt-1">
            Manage your customer database and view conversation history
          </p>
        </div>
        <button className="flex items-center space-x-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors">
          <Plus className="h-4 w-4" />
          <span>Add Customer</span>
        </button>
      </div>

      {/* Search and Filters */}
      <div className="bg-white rounded-lg border border-gray-200 mb-6">
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center space-x-4">
            {/* Search */}
            <div className="flex-1 relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search className="h-4 w-4 text-gray-400" />
              </div>
              <input
                type="text"
                placeholder="Search customers by name, email, or phone..."
                value={searchQuery}
                onChange={handleSearchChange}
                className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              />
            </div>

            {/* Filters */}
            <div className="flex items-center space-x-2">
              <button
                onClick={() => handleFilterChange('has_conversations', !filters.has_conversations)}
                className={`flex items-center space-x-1 px-3 py-2 text-sm rounded-lg border transition-colors ${
                  filters.has_conversations
                    ? 'bg-primary-100 text-primary-700 border-primary-300'
                    : 'bg-gray-100 text-gray-600 border-gray-300 hover:bg-gray-200'
                }`}
              >
                <Filter className="h-3 w-3" />
                <span>Has Conversations</span>
              </button>

              <button
                onClick={() => handleFilterChange('shopify_only', !filters.shopify_only)}
                className={`flex items-center space-x-1 px-3 py-2 text-sm rounded-lg border transition-colors ${
                  filters.shopify_only
                    ? 'bg-primary-100 text-primary-700 border-primary-300'
                    : 'bg-gray-100 text-gray-600 border-gray-300 hover:bg-gray-200'
                }`}
              >
                <span>Shopify Only</span>
              </button>
            </div>
          </div>
        </div>

        {/* Results */}
        <div className="text-sm text-gray-500 px-4 py-2 bg-gray-50">
          {customers.length} customers found
        </div>
      </div>

      {/* Customer List */}
      {customers.length === 0 ? (
        <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Search className="h-8 w-8 text-gray-400" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            {searchQuery || filters.has_conversations || filters.shopify_only
              ? 'No customers found'
              : 'No customers yet'
            }
          </h3>
          <p className="text-gray-500 mb-6 max-w-sm mx-auto">
            {searchQuery || filters.has_conversations || filters.shopify_only
              ? 'Try adjusting your search or filters to find what you\'re looking for.'
              : 'Customers will appear here when they start conversations or are imported from Shopify.'
            }
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="divide-y divide-gray-200">
            {customers.map((customer) => (
              <div
                key={customer.id}
                className="p-4 hover:bg-gray-50 transition-colors cursor-pointer"
                onClick={() => setSelectedCustomer(customer)}
              >
                <div className="flex items-center space-x-4">
                  {/* Avatar */}
                  <div className={`w-12 h-12 rounded-full flex items-center justify-center text-white font-medium ${getAvatarColor(customer.name)}`}>
                    {getInitials(customer.name)}
                  </div>

                  {/* Customer Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-2 mb-1">
                      <h3 className="text-sm font-semibold text-gray-900 truncate">
                        {customer.name}
                      </h3>
                      {customer.shopify_customer_id && (
                        <span className="px-2 py-1 text-xs bg-green-100 text-green-800 rounded-full">
                          Shopify
                        </span>
                      )}
                    </div>

                    <div className="flex items-center space-x-4 text-sm text-gray-500">
                      {customer.email && (
                        <div className="flex items-center space-x-1">
                          <Mail className="h-3 w-3" />
                          <span className="truncate max-w-48">{customer.email}</span>
                        </div>
                      )}
                      {customer.phone_number && (
                        <div className="flex items-center space-x-1">
                          <Phone className="h-3 w-3" />
                          <span>{formatPhoneNumber(customer.phone_number)}</span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center space-x-4 text-xs text-gray-400 mt-1">
                      <span>Joined {formatDate(customer.created_at)}</span>
                      {customer.last_interaction && (
                        <span>Last seen {formatDate(customer.last_interaction)}</span>
                      )}
                    </div>
                  </div>

                  {/* Stats */}
                  <div className="flex items-center space-x-6 text-sm text-gray-500">
                    <div className="text-center">
                      <div className="font-semibold text-gray-900">
                        {customer.conversation_count || 0}
                      </div>
                      <div className="text-xs">Conversations</div>
                    </div>
                    <div className="text-center">
                      <div className="font-semibold text-gray-900">
                        {customer.message_count || 0}
                      </div>
                      <div className="text-xs">Messages</div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center space-x-2">
                    {customer.email && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          window.open(`mailto:${customer.email}`);
                        }}
                        className="p-2 text-gray-400 hover:text-blue-600 rounded-lg transition-colors"
                        title="Send Email"
                      >
                        <Mail className="h-4 w-4" />
                      </button>
                    )}
                    {customer.phone_number && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          window.open(`tel:${customer.phone_number}`);
                        }}
                        className="p-2 text-gray-400 hover:text-green-600 rounded-lg transition-colors"
                        title="Call Customer"
                      >
                        <Phone className="h-4 w-4" />
                      </button>
                    )}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        // Start new conversation
                        console.log('Start conversation with', customer.id);
                      }}
                      className="p-2 text-gray-400 hover:text-primary-600 rounded-lg transition-colors"
                      title="Start Conversation"
                    >
                      <MessageSquare className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Load More */}
      {customers.length > 0 && (
        <div className="mt-6 text-center">
          <button
            onClick={loadCustomers}
            className="px-6 py-2 text-sm text-primary-600 hover:text-primary-700 font-medium"
          >
            Load More Customers
          </button>
        </div>
      )}
    </div>
  );
}
