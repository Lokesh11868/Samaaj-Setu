import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { GlassCard } from '../components/ui/GlassCard';
import { 
  MapPin, 
  AlertTriangle, 
  Users, 
  Clock, 
  TrendingUp, 
  RefreshCw,
  Target
} from 'lucide-react';
import { apiFetch } from '../utils/api';
import { useUser } from '../store/useStore';
import { toast } from 'react-hot-toast';

interface Issue {
  _id: string;
  title: string;
  category: string;
  department: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  status: 'reported' | 'assigned' | 'in_progress' | 'resolved' | 'closed' | 'rejected';
  location?: {
    coordinates: [number, number]; // [lng, lat]
    address?: string;
    ward?: string;
    city?: string;
  };
  createdAt: string;
  updatedAt: string;
}

interface SimpleCluster {
  id: string;
  volumeToken: string;
  areaCode: string;
  center: [number, number]; // [lat, lng]
  issues: Issue[];
  dominantCategory: string;
  priorityScore: number;
  urgencyLevel: string;
  nearbyCount: number;
}

const SimpleClusterDashboard: React.FC = () => {
  const [issues, setIssues] = useState<Issue[]>([]);
  const [clusters, setClusters] = useState<SimpleCluster[]>([]);
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState({
    totalIssues: 0,
    totalClusters: 0,
    highPriorityClusters: 0,
    avgIssuesPerCluster: 0
  });
  const user = useUser();

  // Simple distance calculation (Haversine formula)
  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 6371; // Earth's radius in kilometers
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  };

  // Generate area code from coordinates
  const generateAreaCode = (lat: number, lng: number): string => {
    const roundedLat = Math.round(lat * 1000);
    const roundedLng = Math.round(lng * 1000);
    
    let cityCode = 'UNK';
    if (lat >= 17.2 && lat <= 17.6 && lng >= 78.2 && lng <= 78.7) {
      cityCode = 'HYD';
    } else if (lat >= 12.8 && lat <= 13.2 && lng >= 77.4 && lng <= 77.8) {
      cityCode = 'BLR';
    } else if (lat >= 19.0 && lat <= 19.3 && lng >= 72.7 && lng <= 73.1) {
      cityCode = 'MUM';
    }
    
    return `${cityCode}-${Math.abs(roundedLat)}-${Math.abs(roundedLng)}`;
  };

  // Calculate priority score
  const calculatePriorityScore = (clusterIssues: Issue[]): number => {
    let score = clusterIssues.length * 10; // Volume factor
    
    clusterIssues.forEach(issue => {
      // Severity factor
      switch (issue.severity) {
        case 'critical': score += 50; break;
        case 'high': score += 30; break;
        case 'medium': score += 15; break;
        case 'low': score += 5; break;
      }
      
      // Age factor
      const ageInDays = (Date.now() - new Date(issue.createdAt).getTime()) / (1000 * 60 * 60 * 24);
      if (['reported', 'assigned', 'in_progress'].includes(issue.status)) {
        score += ageInDays * 2;
      }
    });
    
    return Math.round(score);
  };

  // Create clusters from issues
  const createClusters = (allIssues: Issue[]): SimpleCluster[] => {
    const processedIssues = new Set<string>();
    const generatedClusters: SimpleCluster[] = [];
    
    // Filter issues with valid location data
    const validIssues = allIssues.filter(issue => 
      issue.location?.coordinates && issue.location.coordinates.length === 2
    );
    
    validIssues.forEach(issue => {
      if (processedIssues.has(issue._id)) {
        return; // Skip already processed issues
      }
      
      const [issueLng, issueLat] = issue.location!.coordinates;
      
      // Find ALL nearby issues within 4km radius
      const nearbyIssues = validIssues.filter(otherIssue => {
        const [otherLng, otherLat] = otherIssue.location!.coordinates;
        const distance = calculateDistance(issueLat, issueLng, otherLat, otherLng);
        return distance <= 4; // 4km radius
      });
      
      // Only proceed if we found nearby issues
      if (nearbyIssues.length > 0) {
        // Mark ALL nearby issues as processed to avoid duplicates
        nearbyIssues.forEach(nearbyIssue => {
          processedIssues.add(nearbyIssue._id);
        });
        
        // Calculate cluster center (centroid of all issues)
        const centerLat = nearbyIssues.reduce((sum, issue) => sum + issue.location!.coordinates[1], 0) / nearbyIssues.length;
        const centerLng = nearbyIssues.reduce((sum, issue) => sum + issue.location!.coordinates[0], 0) / nearbyIssues.length;
        
        // Find dominant category
        const categoryCount: Record<string, number> = {};
        nearbyIssues.forEach(issue => {
          categoryCount[issue.category] = (categoryCount[issue.category] || 0) + 1;
        });
        const dominantCategory = Object.keys(categoryCount).reduce((a, b) => 
          categoryCount[a] > categoryCount[b] ? a : b
        );
        
        const areaCode = generateAreaCode(centerLat, centerLng);
        const categoryCode = dominantCategory.replace(/\s+/g, '').substring(0, 5).toUpperCase();
        const volumeToken = `VOL-${areaCode}-${categoryCode}-${nearbyIssues.length.toString().padStart(2, '0')}`;
        
        const priorityScore = calculatePriorityScore(nearbyIssues);
        
        let urgencyLevel = 'low';
        if (priorityScore >= 200) urgencyLevel = 'critical';
        else if (priorityScore >= 100) urgencyLevel = 'high';
        else if (priorityScore >= 50) urgencyLevel = 'medium';
        
        generatedClusters.push({
          id: `cluster-${areaCode}`,
          volumeToken,
          areaCode,
          center: [centerLat, centerLng],
          issues: nearbyIssues,
          dominantCategory,
          priorityScore,
          urgencyLevel,
          nearbyCount: nearbyIssues.length
        });
      }
    });
    
    return generatedClusters.sort((a, b) => b.priorityScore - a.priorityScore);
  };

  const loadIssuesAndCreateClusters = async () => {
    setLoading(true);
    try {
      // Load all issues from the database
      const response = await apiFetch<{
        success: boolean;
        data: { issues: Issue[] };
      }>('/api/issues?limit=100');
      
      if (response.success) {
        const allIssues = response.data.issues;
        setIssues(allIssues);
        
        // Create clusters from issues
        const generatedClusters = createClusters(allIssues);
        setClusters(generatedClusters);
        
        // Calculate stats
        setStats({
          totalIssues: allIssues.length,
          totalClusters: generatedClusters.length,
          highPriorityClusters: generatedClusters.filter(c => c.urgencyLevel === 'high' || c.urgencyLevel === 'critical').length,
          avgIssuesPerCluster: generatedClusters.length > 0 ? Math.round(allIssues.length / generatedClusters.length) : 0
        });
        
        console.log('Clustering Results:', {
          totalIssues: allIssues.length,
          issuesWithLocation: allIssues.filter(i => i.location?.coordinates).length,
          clustersGenerated: generatedClusters.length,
          clusters: generatedClusters.map(c => ({
            volumeToken: c.volumeToken,
            issueCount: c.issues.length,
            categories: c.issues.map(i => i.category)
          }))
        });
        
        toast.success(`Generated ${generatedClusters.length} clusters from ${allIssues.length} issues`);
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to load issues');
      console.error('Error loading issues:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadIssuesAndCreateClusters();
  }, []);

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
                Real-time clustering of issues within 4km radius from database
              </p>
            </div>
            <button
              onClick={loadIssuesAndCreateClusters}
              disabled={loading}
              className="px-4 py-2 bg-blue-500/20 border border-blue-400/40 text-blue-200 rounded-lg hover:bg-blue-500/30 disabled:opacity-50 flex items-center gap-2"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              {loading ? 'Generating...' : 'Refresh Clusters'}
            </button>
          </div>

          {/* Statistics Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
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
                <div className="p-2 bg-red-500/20 rounded-lg">
                  <AlertTriangle className="w-5 h-5 text-red-300" />
                </div>
                <div>
                  <div className="text-2xl font-bold text-white">{stats.highPriorityClusters}</div>
                  <div className="text-xs text-gray-400">High Priority</div>
                </div>
              </div>
            </GlassCard>

            <GlassCard className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-yellow-500/20 rounded-lg">
                  <TrendingUp className="w-5 h-5 text-yellow-300" />
                </div>
                <div>
                  <div className="text-2xl font-bold text-white">{stats.avgIssuesPerCluster}</div>
                  <div className="text-xs text-gray-400">Avg per Cluster</div>
                </div>
              </div>
            </GlassCard>
          </div>
        </motion.div>

        {/* Clusters Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {loading && (
            <div className="col-span-full text-center text-gray-400 py-8">
              <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-2" />
              Analyzing issues and generating clusters...
            </div>
          )}

          {!loading && clusters.length === 0 && (
            <div className="col-span-full text-center text-gray-400 py-8">
              <Target className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <h3 className="text-lg font-medium mb-2">No Clusters Found</h3>
              <p className="text-sm">No issues with location data found, or issues are too spread out to form clusters.</p>
            </div>
          )}

          {clusters.map((cluster) => (
            <motion.div
              key={cluster.id}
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
                        {cluster.areaCode} • {cluster.nearbyCount} issues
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
                    <div className="text-xs text-gray-400 mb-1">Category</div>
                    <div className="text-sm font-medium text-white">{cluster.dominantCategory}</div>
                  </div>
                </div>

                <div className="mb-4">
                  <div className="text-sm text-gray-300 mb-2">
                    Location: {cluster.center[0].toFixed(4)}, {cluster.center[1].toFixed(4)}
                  </div>
                  <div className="text-sm text-gray-300">
                    Status Distribution:
                  </div>
                  <div className="flex gap-2 mt-1 flex-wrap">
                    {Object.entries(
                      cluster.issues.reduce((acc, issue) => {
                        acc[issue.status] = (acc[issue.status] || 0) + 1;
                        return acc;
                      }, {} as Record<string, number>)
                    ).map(([status, count]) => (
                      <span key={status} className="text-xs px-2 py-1 bg-white/10 rounded text-gray-300">
                        {status}: {count}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm text-gray-400">
                    <MapPin className="w-4 h-4" />
                    <span>4km radius cluster</span>
                  </div>
                  <div className="text-sm text-blue-300">
                    {cluster.issues.length} issues clustered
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

export default SimpleClusterDashboard;
