import React, { useState, useEffect } from 'react';
import { Plus, Play, Pause, Edit, Trash2, GitBranch } from 'lucide-react';
import { journeyAPI } from '../services/api';
import { formatDate, getChannelInfo } from '../utils/helpers';
import toast from 'react-hot-toast';

export default function Journeys() {
  const [journeys, setJourneys] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedJourney, setSelectedJourney] = useState(null);

  useEffect(() => {
    loadJourneys();
  }, []);

  const loadJourneys = async () => {
    try {
      setLoading(true);
      const response = await journeyAPI.getJourneys();
      setJourneys(response.data || []);
    } catch (error) {
      console.error('Error loading journeys:', error);
      toast.error('Failed to load journeys');
    } finally {
      setLoading(false);
    }
  };

  const toggleJourney = async (journeyId) => {
    try {
      await journeyAPI.toggleJourney(journeyId);
      await loadJourneys();
      toast.success('Journey status updated');
    } catch (error) {
      console.error('Error toggling journey:', error);
      toast.error('Failed to update journey status');
    }
  };

  const deleteJourney = async (journeyId) => {
    if (!window.confirm('Are you sure you want to delete this journey?')) {
      return;
    }

    try {
      await journeyAPI.deleteJourney(journeyId);
      await loadJourneys();
      toast.success('Journey deleted');
    } catch (error) {
      console.error('Error deleting journey:', error);
      toast.error('Failed to delete journey');
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-48 mb-6"></div>
          <div className="grid gap-6">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="bg-white p-6 rounded-lg border border-gray-200">
                <div className="h-6 bg-gray-200 rounded w-64 mb-4"></div>
                <div className="h-4 bg-gray-200 rounded w-32 mb-2"></div>
                <div className="h-4 bg-gray-200 rounded w-48"></div>
              </div>
            ))}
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
          <h1 className="text-2xl font-bold text-gray-900">Journey Automation</h1>
          <p className="text-gray-600 mt-1">
            Automate customer communication workflows based on triggers
          </p>
        </div>
        <button className="flex items-center space-x-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors">
          <Plus className="h-4 w-4" />
          <span>Create Journey</span>
        </button>
      </div>

      {/* Journey List */}
      {journeys.length === 0 ? (
        <div className="text-center py-12">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <GitBranch className="h-8 w-8 text-gray-400" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No journeys yet</h3>
          <p className="text-gray-500 mb-6 max-w-sm mx-auto">
            Create your first automated journey to start engaging customers based on their actions.
          </p>
          <button className="flex items-center space-x-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors mx-auto">
            <Plus className="h-4 w-4" />
            <span>Create Your First Journey</span>
          </button>
        </div>
      ) : (
        <div className="grid gap-6">
          {journeys.map((journey) => (
            <div key={journey.id} className="bg-white p-6 rounded-lg border border-gray-200 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-2">
                    <h3 className="text-lg font-semibold text-gray-900">{journey.name}</h3>
                    <span className={`px-2 py-1 text-xs rounded-full ${
                      journey.is_active 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-gray-100 text-gray-800'
                    }`}>
                      {journey.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  
                  <div className="text-sm text-gray-600 mb-4">
                    <span className="font-medium">Trigger:</span> {journey.trigger_event.replace('_', ' ')}
                  </div>

                  <div className="flex items-center space-x-6 text-sm text-gray-500">
                    <span>{journey.step_count || 0} steps</span>
                    <span>{journey.execution_count || 0} executions</span>
                    <span>Created {formatDate(journey.created_at)}</span>
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => toggleJourney(journey.id)}
                    className={`p-2 rounded-lg transition-colors ${
                      journey.is_active
                        ? 'text-yellow-600 hover:bg-yellow-50'
                        : 'text-green-600 hover:bg-green-50'
                    }`}
                    title={journey.is_active ? 'Pause Journey' : 'Activate Journey'}
                  >
                    {journey.is_active ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  </button>
                  
                  <button
                    onClick={() => setSelectedJourney(journey)}
                    className="p-2 text-gray-600 hover:bg-gray-50 rounded-lg transition-colors"
                    title="Edit Journey"
                  >
                    <Edit className="h-4 w-4" />
                  </button>
                  
                  <button
                    onClick={() => deleteJourney(journey.id)}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    title="Delete Journey"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Journey Steps Preview */}
              {journey.steps && journey.steps.length > 0 && (
                <div className="mt-4 pt-4 border-t border-gray-200">
                  <h4 className="text-sm font-medium text-gray-900 mb-3">Journey Steps:</h4>
                  <div className="space-y-2">
                    {journey.steps.slice(0, 3).map((step, index) => {
                      const channelInfo = getChannelInfo(step.channel);
                      return (
                        <div key={step.id} className="flex items-center space-x-3 text-sm">
                          <div className="w-6 h-6 bg-primary-100 text-primary-600 rounded-full flex items-center justify-center text-xs font-medium">
                            {step.step_order}
                          </div>
                          <div className={`w-4 h-4 ${channelInfo.bgColor} rounded flex items-center justify-center`}>
                            <span className="text-xs">{channelInfo.icon}</span>
                          </div>
                          <span className="text-gray-600">
                            Send via {channelInfo.name}
                            {step.delay_seconds > 0 && (
                              <span className="text-gray-400 ml-2">
                                (after {Math.floor(step.delay_seconds / 3600)}h {Math.floor((step.delay_seconds % 3600) / 60)}m)
                              </span>
                            )}
                          </span>
                        </div>
                      );
                    })}
                    {journey.steps.length > 3 && (
                      <div className="text-xs text-gray-500 ml-9">
                        +{journey.steps.length - 3} more steps
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
