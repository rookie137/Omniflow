import React from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';
import { useWebSocket } from '../../contexts/WebSocketContext';

export default function Layout() {
  const { connectionStatus } = useWebSocket();

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Sidebar */}
      <Sidebar />
      
      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <Header />
        
        {/* Connection status indicator */}
        {connectionStatus !== 'connected' && (
          <div className={`px-4 py-2 text-sm text-center ${
            connectionStatus === 'connecting' || connectionStatus === 'reconnecting'
              ? 'bg-yellow-100 text-yellow-800'
              : connectionStatus === 'failed' || connectionStatus === 'error'
              ? 'bg-red-100 text-red-800'
              : 'bg-gray-100 text-gray-800'
          }`}>
            {connectionStatus === 'connecting' && 'Connecting to real-time updates...'}
            {connectionStatus === 'reconnecting' && 'Reconnecting to real-time updates...'}
            {connectionStatus === 'failed' && 'Failed to connect to real-time updates'}
            {connectionStatus === 'error' && 'Connection error - some features may not work'}
            {connectionStatus === 'disconnected' && 'Disconnected from real-time updates'}
          </div>
        )}
        
        {/* Page content */}
        <main className="flex-1 overflow-hidden">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
