import React, { useState, useEffect } from 'react';
import { useConversation } from '../contexts/ConversationContext';
import { useWebSocket } from '../contexts/WebSocketContext';
import ConversationList from '../components/Conversations/ConversationList';
import ConversationView from '../components/Conversations/ConversationView';
import DashboardStats from '../components/Dashboard/DashboardStats';
import { cn } from '../utils/helpers';

export default function Dashboard() {
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [showMobileConversation, setShowMobileConversation] = useState(false);
  
  const { 
    conversations, 
    activeConversation, 
    loadConversation, 
    setActiveConversation,
    loading 
  } = useConversation();
  
  const { joinConversation } = useWebSocket();

  // Handle conversation selection
  const handleConversationSelect = async (conversation) => {
    setSelectedConversation(conversation);
    setShowMobileConversation(true);
    
    try {
      await loadConversation(conversation.id);
      setActiveConversation(conversation);
      
      // Join WebSocket room for real-time updates
      joinConversation(conversation.id);
    } catch (error) {
      console.error('Error loading conversation:', error);
    }
  };

  // Handle back to list on mobile
  const handleBackToList = () => {
    setShowMobileConversation(false);
    setSelectedConversation(null);
    setActiveConversation(null);
  };

  return (
    <div className="flex flex-col h-full bg-gray-50">
      {/* Stats Header */}
      <div className="bg-white border-b border-gray-200 p-6">
        <DashboardStats />
      </div>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Conversation List */}
        <div className={cn(
          "w-full md:w-80 lg:w-96 bg-white border-r border-gray-200 flex flex-col",
          showMobileConversation && "hidden md:flex"
        )}>
          <div className="p-4 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">
              Conversations
            </h2>
            <p className="text-sm text-gray-500 mt-1">
              {conversations.length} total conversations
            </p>
          </div>
          
          <div className="flex-1 overflow-hidden">
            <ConversationList
              conversations={conversations}
              selectedConversation={selectedConversation}
              onConversationSelect={handleConversationSelect}
              loading={loading}
            />
          </div>
        </div>

        {/* Conversation View */}
        <div className={cn(
          "flex-1 flex flex-col",
          !showMobileConversation && "hidden md:flex"
        )}>
          {activeConversation ? (
            <ConversationView
              conversation={activeConversation}
              onBack={handleBackToList}
            />
          ) : (
            <div className="flex-1 flex items-center justify-center bg-gray-50">
              <div className="text-center">
                <div className="w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg
                    className="w-8 h-8 text-gray-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                    />
                  </svg>
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  Select a conversation
                </h3>
                <p className="text-gray-500 max-w-sm">
                  Choose a conversation from the list to start viewing and responding to customer messages.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
