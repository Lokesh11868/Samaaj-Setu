import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { GlassCard } from '../components/ui/GlassCard';
import { 
  MapPin, 
  AlertTriangle, 
  Users, 
  Clock, 
  TrendingUp, 
  Filter,
  RefreshCw,
  Eye,
  Target
} from 'lucide-react';
import { apiFetch } from '../utils/api';
import { useUser } from '../store/useStore';
import { toast } from 'react-hot-toast';

interface IssueCluster {
  _id: string;
  clusterId: string;
  volumeToken: string;
  areaCode: string;
  center: {
    type: 'Point';
    coordinates: [number, number]; // [lng, lat]
  };
  issueCount: number;
  dominantCategory: string;
  priorityScore: number;
  status: 'active' | 'resolved' | 'archived';
  urgencyLevel: string;
  completionPercentage: number;
  metadata: {
    averageSeverity: string;
    oldestIssueDate: string;
    newestIssueDate: string;
    resolvedCount: number;
    pendingCount: number;
  };
  createdAt: string;
  updatedAt: string;
}

interface ClusterStats {
  totalClusters: number;
  totalIssues: number;
  avgPriorityScore: number;
  criticalClusters: number;
  highPriorityClusters: number;
}

const ClusterDashboard: React.FC = () => {
  const [clusters, setClusters] = useState<IssueCluster[]>([]);
  const [stats, setStats] = useState<ClusterStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState({
    status: 'active',
    category: '',
    minPriority: '',
    sortBy: 'priorityScore'
  });
  const user = useUser();

  const loadClusters = async () => {
    setLoading(true);
    try {
      // First try to load existing clusters
      const params = new URLSearchParams();
      if (filter.status) params.append('status', filter.status);
      if (filter.category) params.append('category', filter.category);
      if (filter.minPriority) params.append('minPriority', filter.minPriority);
      params.append('sortBy', filter.sortBy);
      params.append('limit', '20');

      const response = await apiFetch<{
        success: boolean;
        data: { clusters: IssueCluster[] };
      }>(`/api/clusters?${params.toString()}`);

      if (response.success && response.data.clusters.length > 0) {
        setClusters(response.data.clusters);
      } else {
        // If no clusters exist, show message to generate them
        console.log('No clusters found, user needs to generate them first');
        setClusters([]);
      }
    } catch (error: any) {
      console.error('Error loading clusters:', error);
      // If API doesn't exist yet, show empty state
      setClusters([]);
    } finally {
      setLoading(false);
    }
  };

  const loadStats = async () => {
    try {
      const response = await apiFetch<{
        success: boolean;
        data: { statistics: ClusterStats };
      }>('/api/clusters/dashboard/priority');

      if (response.success) {
        setStats(response.data.statistics);
      }
    } catch (error: any) {
      console.error('Failed to load stats:', error);
    }
  };

  const generateClusters = async () => {
    setLoading(true);
    try {
      const response = await apiFetch<{
        success: boolean;
        message: string;
      }>('/api/clusters/generate', {
        method: 'POST',
        body: JSON.stringify({ radiusKm: 4, forceRegenerate: false })
      });

      if (response.success) {
        toast.success(response.message);
        await loadClusters();
        await loadStats();
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to generate clusters');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadClusters();
    loadStats();
  }, [filter]);

  const getUrgencyColor = (urgency: string) => {
    switch (urgency) {
      case 'critical': return 'bg-red-500/20 text-red-300 border-red-400/30';
      case 'high': return 'bg-orange-500/20 text-orange-300 border-orange-400/30';
      case 'medium': return 'bg-yellow-500/20 text-yellow-300 border-yellow-400/30';
      default: return 'bg-blue-500/20 text-blue-300 border-blue-400/30';
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'Waste Management': return '🗑️';
      case 'Road Infrastructure': return '🛣️';
      case 'Water Supply': return '💧';
      case 'Street Lighting': return '💡';
      case 'Public Safety': return '🚨';
      case 'Environmental': return '🌱';
      case 'Transportation': return '🚌';
      case 'Healthcare': return '🏥';
      case 'Education': return '🎓';
      default: return '📋';
    }
  };

  return (
    <div className="min-h-screen pt-24 px-6">
      <div className="container mx-auto max-w-7xl">
        <motion.div 
          initial={{ opacity: 0, y: 20 }} 
          animate={{ opacity: 1, y: 0 }} 
          className="mb-8"
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-3xl font-bold text-white flex items-center gap-2">
                <Target className="w-7 h-7" />
                Issue Clusters & Volume Analysis
              </h1>
              <p className="text-gray-400 mt-2">
                Automated routing and prioritization based on location clustering (4km radius)
              </p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={loadClusters}
                disabled={loading}
                className="px-4 py-2 bg-blue-500/20 border border-blue-400/40 text-blue-200 rounded-lg hover:bg-blue-500/30 disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
              {(user?.role === 'department_head' || user?.role === 'super_admin') && (
                <button
                  onClick={generateClusters}
                  disabled={loading}
                  className="px-4 py-2 bg-green-500/20 border border-green-400/40 text-green-200 rounded-lg hover:bg-green-500/30 disabled:opacity-50"
                >
                  Generate Clusters
                </button>
              )}
            </div>
          </div>

          {/* Statistics Cards */}
          {stats && (
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-6">
              <GlassCard className="p-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-blue-500/20 rounded-lg">
                    <Target className="w-5 h-5 text-blue-300" />
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-white">{stats.totalClusters}</div>
                    <div className="text-xs text-gray-400">Total Clusters</div>
                  </div>
                </div>
              </GlassCard>

              <GlassCard className="p-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-green-500/20 rounded-lg">
                    <Users className="w-5 h-5 text-green-300" />
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-white">{stats.totalIssues}</div>
                    <div className="text-xs text-gray-400">Total Issues</div>
                  </div>
                </div>
              </GlassCard>

              <GlassCard className="p-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-yellow-500/20 rounded-lg">
                    <TrendingUp className="w-5 h-5 text-yellow-300" />
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-white">{Math.round(stats.avgPriorityScore)}</div>
                    <div className="text-xs text-gray-400">Avg Priority</div>
                  </div>
                </div>
              </GlassCard>

              <GlassCard className="p-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-red-500/20 rounded-lg">
                    <AlertTriangle className="w-5 h-5 text-red-300" />
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-white">{stats.criticalClusters}</div>
                    <div className="text-xs text-gray-400">Critical</div>
                  </div>
                </div>
              </GlassCard>

              <GlassCard className="p-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-orange-500/20 rounded-lg">
                    <Clock className="w-5 h-5 text-orange-300" />
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-white">{stats.highPriorityClusters}</div>
                    <div className="text-xs text-gray-400">High Priority</div>
                  </div>
                </div>
              </GlassCard>
            </div>
          )}
        </motion.div>

        {/* Filters */}
        <GlassCard className="p-4 mb-6">
          <div className="flex items-center gap-4 flex-wrap">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-gray-400" />
              <span className="text-sm text-gray-300">Filters:</span>
            </div>
            
            <select
              value={filter.status}
              onChange={(e) => setFilter(prev => ({ ...prev, status: e.target.value }))}
              className="bg-white/10 border border-white/20 rounded-lg px-3 py-1 text-white text-sm"
            >
              <option value="active">Active</option>
              <option value="resolved">Resolved</option>
              <option value="archived">Archived</option>
              <option value="">All Status</option>
            </select>

            <select
              value={filter.category}
              onChange={(e) => setFilter(prev => ({ ...prev, category: e.target.value }))}
              className="bg-white/10 border border-white/20 rounded-lg px-3 py-1 text-white text-sm"
            >
              <option value="">All Categories</option>
              <option value="Waste Management">Waste Management</option>
              <option value="Road Infrastructure">Road Infrastructure</option>
              <option value="Water Supply">Water Supply</option>
              <option value="Street Lighting">Street Lighting</option>
              <option value="Public Safety">Public Safety</option>
              <option value="Environmental">Environmental</option>
              <option value="Transportation">Transportation</option>
              <option value="Healthcare">Healthcare</option>
              <option value="Education">Education</option>
            </select>

            <select
              value={filter.minPriority}
              onChange={(e) => setFilter(prev => ({ ...prev, minPriority: e.target.value }))}
              className="bg-white/10 border border-white/20 rounded-lg px-3 py-1 text-white text-sm"
            >
              <option value="">All Priorities</option>
              <option value="200">Critical (200+)</option>
              <option value="100">High (100+)</option>
              <option value="50">Medium (50+)</option>
            </select>

            <select
              value={filter.sortBy}
              onChange={(e) => setFilter(prev => ({ ...prev, sortBy: e.target.value }))}
              className="bg-white/10 border border-white/20 rounded-lg px-3 py-1 text-white text-sm"
            >
              <option value="priorityScore">Priority Score</option>
              <option value="issueCount">Issue Count</option>
              <option value="createdAt">Date Created</option>
            </select>
          </div>
        </GlassCard>

        {/* Clusters Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {loading && (
            <div className="col-span-full text-center text-gray-400 py-8">
              <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-2" />
              Loading clusters...
            </div>
          )}

          {!loading && clusters.length === 0 && (
            <div className="col-span-full text-center text-gray-400 py-8">
              No clusters found. Try adjusting your filters or generate new clusters.
            </div>
          )}

          {clusters.map((cluster) => (
            <motion.div
              key={cluster._id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="group"
            >
              <GlassCard className="p-6 hover:bg-white/10 transition-all duration-300">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="text-2xl">
                      {getCategoryIcon(cluster.dominantCategory)}
                    </div>
                    <div>
                      <div className="font-bold text-white text-lg">
                        {cluster.volumeToken}
                      </div>
                      <div className="text-sm text-gray-400">
                        {cluster.areaCode} • {cluster.issueCount} issues
                      </div>
                    </div>
                  </div>
                  <div className={`text-xs px-2 py-1 rounded-full border ${getUrgencyColor(cluster.urgencyLevel)}`}>
                    {cluster.urgencyLevel.toUpperCase()}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div className="bg-white/5 rounded-lg p-3">
                    <div className="text-xs text-gray-400 mb-1">Priority Score</div>
                    <div className="text-xl font-bold text-white">{cluster.priorityScore}</div>
                  </div>
                  <div className="bg-white/5 rounded-lg p-3">
                    <div className="text-xs text-gray-400 mb-1">Completion</div>
                    <div className="text-xl font-bold text-white">{cluster.completionPercentage}%</div>
                  </div>
                </div>

                <div className="mb-4">
                  <div className="text-sm text-gray-300 mb-2">Category: {cluster.dominantCategory}</div>
                  <div className="text-sm text-gray-300 mb-2">
                    Severity: <span className="capitalize">{cluster.metadata.averageSeverity}</span>
                  </div>
                  <div className="text-sm text-gray-300">
                    Pending: {cluster.metadata.pendingCount} | Resolved: {cluster.metadata.resolvedCount}
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm text-gray-400">
                    <MapPin className="w-4 h-4" />
                    <span>
                      {cluster.center.coordinates[1].toFixed(4)}, {cluster.center.coordinates[0].toFixed(4)}
                    </span>
                  </div>
                  <button className="flex items-center gap-2 text-sm text-blue-300 hover:text-blue-200">
                    <Eye className="w-4 h-4" />
                    View Details
                  </button>
                </div>

                <div className="mt-3 pt-3 border-t border-white/10">
                  <div className="text-xs text-gray-400">
                    Created: {new Date(cluster.createdAt).toLocaleDateString()}
                    {cluster.updatedAt !== cluster.createdAt && (
                      <span> • Updated: {new Date(cluster.updatedAt).toLocaleDateString()}</span>
                    )}
                  </div>
                </div>
              </GlassCard>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ClusterDashboard;
