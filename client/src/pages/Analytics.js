import React from 'react';
import { BarChart3, TrendingUp, Users, MessageSquare } from 'lucide-react';

export default function Analytics() {
  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Analytics & Reports</h1>
        <p className="text-gray-600 mt-1">
          Track performance metrics and gain insights into your customer communications
        </p>
      </div>

      {/* Coming Soon */}
      <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
        <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <BarChart3 className="h-8 w-8 text-primary-600" />
        </div>
        <h3 className="text-lg font-medium text-gray-900 mb-2">
          Analytics Dashboard Coming Soon
        </h3>
        <p className="text-gray-500 mb-6 max-w-md mx-auto">
          We're building comprehensive analytics to help you understand your customer engagement patterns, response times, and conversion metrics.
        </p>
        
        {/* Preview Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto">
          <div className="bg-gray-50 p-6 rounded-lg">
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mx-auto mb-3">
              <MessageSquare className="h-6 w-6 text-blue-600" />
            </div>
            <h4 className="font-semibold text-gray-900 mb-2">Message Analytics</h4>
            <p className="text-sm text-gray-600">
              Track message volume, response times, and engagement rates across all channels.
            </p>
          </div>

          <div className="bg-gray-50 p-6 rounded-lg">
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mx-auto mb-3">
              <Users className="h-6 w-6 text-green-600" />
            </div>
            <h4 className="font-semibold text-gray-900 mb-2">Customer Insights</h4>
            <p className="text-sm text-gray-600">
              Understand customer behavior, satisfaction scores, and journey completion rates.
            </p>
          </div>

          <div className="bg-gray-50 p-6 rounded-lg">
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mx-auto mb-3">
              <TrendingUp className="h-6 w-6 text-purple-600" />
            </div>
            <h4 className="font-semibold text-gray-900 mb-2">Performance Metrics</h4>
            <p className="text-sm text-gray-600">
              Monitor conversion rates, revenue attribution, and ROI from automated journeys.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
