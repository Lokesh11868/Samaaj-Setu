import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { GlassCard } from '../components/ui/GlassCard';
import { Search, MapPin, CheckCircle2, AlertTriangle, Clock, User, Wrench, CheckCircle, XCircle, Target } from 'lucide-react';

interface TrackedIssue {
  token: string;
  title: string;
  category: string;
  department: string;
  severity: 'low' | 'medium' | 'high' | 'critical' | string;
  status: 'reported' | 'assigned' | 'in_progress' | 'resolved' | 'closed' | 'rejected' | string;
  updatedAt: string;
  createdAt: string;
  location?: {
    type: 'Point';
    coordinates: [number, number]; // [lng, lat]
  };
  // Clustering information
  volumeToken?: string;
  areaCode?: string;
  priorityScore?: number;
  routingInfo?: {
    suggestedDepartment: string;
    routingReason: string;
    isHighVolumeArea: boolean;
    nearbyIssuesCount: number;
  };
}

const statusColor = (s: string) => {
  switch (s) {
    case 'reported': return 'bg-blue-500/20 text-blue-300 border-blue-400/30';
    case 'assigned': return 'bg-purple-500/20 text-purple-300 border-purple-400/30';
    case 'in_progress': return 'bg-yellow-500/20 text-yellow-300 border-yellow-400/30';
    case 'resolved': return 'bg-green-500/20 text-green-300 border-green-400/30';
    case 'closed': return 'bg-gray-500/20 text-gray-300 border-gray-400/30';
    case 'rejected': return 'bg-red-500/20 text-red-300 border-red-400/30';
    default: return 'bg-white/10 text-white border-white/20';
  }
};

// Progress bar component
const StatusProgressBar: React.FC<{ currentStatus: string }> = ({ currentStatus }) => {
  const steps = [
    { 
      key: 'reported', 
      label: 'Reported', 
      icon: Clock, 
      description: 'Issue submitted by citizen'
    },
    { 
      key: 'assigned', 
      label: 'Assigned', 
      icon: User, 
      description: 'Assigned to municipal staff'
    },
    { 
      key: 'in_progress', 
      label: 'In Progress', 
      icon: Wrench, 
      description: 'Work is being carried out'
    },
    { 
      key: 'resolved', 
      label: 'Resolved', 
      icon: CheckCircle, 
      description: 'Issue has been fixed'
    }
  ];

  // Handle special cases
  if (currentStatus === 'rejected') {
    return (
      <div className="mb-6">
        <div className="flex items-center justify-center p-4 rounded-lg border border-red-400/40 bg-red-500/10">
          <XCircle className="w-6 h-6 text-red-400 mr-2" />
          <span className="text-red-300 font-medium">Issue Rejected</span>
        </div>
      </div>
    );
  }

  if (currentStatus === 'closed') {
    return (
      <div className="mb-6">
        <div className="flex items-center justify-center p-4 rounded-lg border border-gray-400/40 bg-gray-500/10">
          <CheckCircle className="w-6 h-6 text-gray-400 mr-2" />
          <span className="text-gray-300 font-medium">Issue Closed</span>
        </div>
      </div>
    );
  }

  const currentStepIndex = steps.findIndex(step => step.key === currentStatus);
  const progressPercentage = currentStepIndex >= 0 ? ((currentStepIndex + 1) / steps.length) * 100 : 0;

  return (
    <div className="mb-6">
      <div className="mb-4">
        <div className="flex justify-between items-center mb-2">
          <span className="text-sm font-medium text-gray-300">Progress</span>
          <span className="text-sm text-gray-400">{Math.round(progressPercentage)}% Complete</span>
        </div>
        <div className="w-full bg-white/10 rounded-full h-2">
          <motion.div 
            className="bg-gradient-to-r from-blue-500 to-green-500 h-2 rounded-full"
            initial={{ width: 0 }}
            animate={{ width: `${progressPercentage}%` }}
            transition={{ duration: 1, ease: "easeOut" }}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {steps.map((step, index) => {
          const isCompleted = index <= currentStepIndex;
          const isCurrent = index === currentStepIndex;
          const IconComponent = step.icon;

          return (
            <motion.div
              key={step.key}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className={`p-3 rounded-lg border transition-all duration-300 ${
                isCompleted 
                  ? isCurrent 
                    ? 'border-blue-400/60 bg-blue-500/20' 
                    : 'border-green-400/60 bg-green-500/20'
                  : 'border-white/20 bg-white/5'
              }`}
            >
              <div className="flex items-center mb-2">
                <div className={`p-2 rounded-full mr-3 ${
                  isCompleted 
                    ? isCurrent 
                      ? 'bg-blue-500/30 text-blue-300' 
                      : 'bg-green-500/30 text-green-300'
                    : 'bg-white/10 text-gray-400'
                }`}>
                  <IconComponent className="w-4 h-4" />
                </div>
                <div>
                  <div className={`font-medium text-sm ${
                    isCompleted 
                      ? isCurrent 
                        ? 'text-blue-300' 
                        : 'text-green-300'
                      : 'text-gray-400'
                  }`}>
                    {step.label}
                  </div>
                  {isCurrent && (
                    <div className="text-xs text-blue-400 font-medium">Current</div>
                  )}
                </div>
              </div>
              <div className={`text-xs ${
                isCompleted ? 'text-gray-300' : 'text-gray-500'
              }`}>
                {step.description}
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};

const TrackStatus: React.FC = () => {
  const [token, setToken] = useState('');
  const [loading, setLoading] = useState(false);
  const [issue, setIssue] = useState<TrackedIssue | null>(null);
  const [error, setError] = useState<string | null>(null);
  const location = useLocation();

  const fetchStatus = async (useMock = false) => {
    setError(null);
    setIssue(null);
    setLoading(true);
    try {
      if (useMock) {
        // Mock payload
        const mock: TrackedIssue = {
          token: token || 'ISS-DEMO1234',
          title: 'Waste infront of my house',
          category: 'Waste Management',
          department: 'Sanitation',
          severity: 'medium',
          status: 'resolved',
          createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
          updatedAt: new Date().toISOString(),
          location: { type: 'Point', coordinates: [78.3591, 17.4399] },
          // Mock clustering data
          volumeToken: 'VOL-HYD-17439-78359-WASTE-05',
          areaCode: 'HYD-17439-78359',
          priorityScore: 85,
          routingInfo: {
            suggestedDepartment: 'Sanitation',
            routingReason: 'Automated routing based on category "Waste Management" and location analysis',
            isHighVolumeArea: true,
            nearbyIssuesCount: 5
          },
        };
        setIssue(mock);
        return;
      }

      const res = await fetch(`http://localhost:5000/api/issues/track/${encodeURIComponent(token)}`);
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || 'Failed to fetch status');
      }
      setIssue(data.data as TrackedIssue);
    } catch (e: any) {
      setError(e?.message || 'Failed to fetch status');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen pt-24 px-6">
      <div className="container mx-auto max-w-3xl">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <h1 className="text-3xl font-bold text-white flex items-center gap-2">
            <Search className="w-7 h-7"/> Track Complaint Status
          </h1>
          <p className="text-gray-400 mt-2">Enter your ticket ID to view the current status and details of your complaint.</p>
        </motion.div>

        <GlassCard className="p-6">
          <div className="flex flex-col md:flex-row gap-3">
            <input
              type="text"
              placeholder="Enter Ticket ID (e.g., ISS-XXXX or CIT-XXXX)"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              className="flex-1 bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <div className="flex gap-2">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => fetchStatus(false)}
                disabled={!token || loading}
                className="px-5 py-3 rounded-xl bg-blue-500/90 hover:bg-blue-600 text-white disabled:opacity-50"
              >
                Check Status
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => fetchStatus(true)}
                disabled={loading}
                className="px-5 py-3 rounded-xl bg-white/10 border border-white/20 text-white"
              >
                Use Mock
              </motion.button>
            </div>
          </div>

          {loading && <div className="text-gray-400 mt-4">Loading...</div>}
          {error && <div className="text-red-400 mt-4">{error}</div>}

          {issue && (
            <div className="mt-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-white text-lg font-semibold">{issue.title}</div>
                  <div className="text-gray-400 text-sm">Ticket: {issue.token}</div>
                </div>
                <div className={`text-xs px-3 py-1 rounded-full border ${statusColor(issue.status)}`}>
                  {issue.status === 'in_progress' ? 'In Progress' : issue.status.charAt(0).toUpperCase() + issue.status.slice(1)}
                </div>
              </div>

              {/* Progress Bar */}
              <StatusProgressBar currentStatus={issue.status} />

              {/* Volume Information */}
              {issue.volumeToken && (
                <div className="p-4 rounded-lg bg-blue-500/10 border border-blue-400/30 mb-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Target className="w-5 h-5 text-blue-300" />
                    <span className="font-medium text-blue-300">Volume Analysis</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                    <div>
                      <span className="text-gray-400">Volume Token:</span>
                      <div className="font-mono text-blue-300">{issue.volumeToken}</div>
                    </div>
                    <div>
                      <span className="text-gray-400">Area Code:</span>
                      <div className="font-mono text-blue-300">{issue.areaCode}</div>
                    </div>
                    {issue.priorityScore && (
                      <div>
                        <span className="text-gray-400">Priority Score:</span>
                        <div className="text-blue-300 font-medium">{issue.priorityScore}</div>
                      </div>
                    )}
                    {issue.routingInfo && (
                      <div>
                        <span className="text-gray-400">Nearby Issues:</span>
                        <div className="text-blue-300 font-medium">{issue.routingInfo.nearbyIssuesCount} in 4km radius</div>
                      </div>
                    )}
                  </div>
                  {issue.routingInfo?.isHighVolumeArea && (
                    <div className="mt-2 text-xs text-orange-300 bg-orange-500/10 px-2 py-1 rounded border border-orange-400/30">
                      🔥 High Volume Area - Priority handling enabled
                    </div>
                  )}
                </div>
              )}

              <div className="grid md:grid-cols-2 gap-4">
                <div className="p-3 rounded-lg bg-white/5 border border-white/10">
                  <div className="text-gray-400 text-xs">Category</div>
                  <div className="text-white">{issue.category}</div>
                </div>
                <div className="p-3 rounded-lg bg-white/5 border border-white/10">
                  <div className="text-gray-400 text-xs">Department</div>
                  <div className="text-white">{issue.department}</div>
                </div>
                <div className="p-3 rounded-lg bg-white/5 border border-white/10">
                  <div className="text-gray-400 text-xs">Severity</div>
                  <div className="text-white capitalize">{issue.severity}</div>
                </div>
                <div className="p-3 rounded-lg bg-white/5 border border-white/10">
                  <div className="text-gray-400 text-xs">Updated</div>
                  <div className="text-white">{new Date(issue.updatedAt).toLocaleString()}</div>
                </div>
              </div>

              {issue.location?.coordinates && (
                <div className="p-3 rounded-lg bg-white/5 border border-white/10 flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-blue-300"/>
                  <div className="text-gray-300 text-sm">
                    {issue.location.coordinates[1].toFixed(6)}, {issue.location.coordinates[0].toFixed(6)}
                    <a
                      className="ml-3 text-blue-400 hover:text-blue-300 underline"
                      href={`https://maps.google.com/?q=${issue.location.coordinates[1]},${issue.location.coordinates[0]}`}
                      target="_blank" rel="noreferrer"
                    >
                      View on Map
                    </a>
                  </div>
                </div>
              )}

              {issue.status === 'resolved' && (
                <div className="p-3 rounded-lg border border-green-400/40 bg-green-500/10 text-green-300 flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5"/>
                  This issue has been resolved. Thank you for your patience.
                </div>
              )}

              {issue.status === 'rejected' && (
                <div className="p-3 rounded-lg border border-red-400/40 bg-red-500/10 text-red-300 flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5"/>
                  This report was rejected. Please check details or submit a new report.
                </div>
              )}
            </div>
          )}
        </GlassCard>
      </div>
    </div>
  );
};

export default TrackStatus;
