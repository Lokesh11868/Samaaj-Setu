import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { 
  BarChart3, 
  TrendingUp, 
  Clock,
  Target,
  AlertTriangle,
  CheckCircle,
  Calendar,
  Filter,
  Download,
  Users,
  MapPin,
  PieChart,
  Activity
} from 'lucide-react';
import { GlassCard } from '../components/ui/GlassCard';
import { apiFetch } from '../utils/api';
import { toast } from 'react-hot-toast';

// Chart.js imports
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  TimeScale,
} from 'chart.js';
import { Bar, Line, Pie, Doughnut } from 'react-chartjs-2';
// import 'chartjs-adapter-date-fns'; // Not needed for basic charts

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  TimeScale
);

interface AnalyticsData {
  totalIssues: number;
  resolvedIssues: number;
  avgResolutionTime: number;
  issuesByCategory: Record<string, number>;
  issuesByStatus: Record<string, number>;
  issuesByDepartment: Record<string, number>;
  resolutionTimeByCategory: Record<string, number>;
  monthlyTrends: Array<{
    month: string;
    reported: number;
    resolved: number;
    avgResolutionTime: number;
  }>;
  severityDistribution: Record<string, number>;
  departmentPerformance: Array<{
    department: string;
    totalIssues: number;
    resolvedIssues: number;
    avgResolutionTime: number;
    resolutionRate: number;
  }>;
}

// Generate mock data for demonstration (using exact 8 categories from UI)
const generateMockData = () => {
  // Categories exactly as shown in Report Issue form (only 8)
  const categories = ['Road Issues', 'Waste Management', 'Water & Drainage', 'Electricity', 'Public Safety', 'Environment', 'Transportation', 'Healthcare'];
  
  // Corresponding departments for backend compatibility
  const departments = ['Public Works', 'Sanitation', 'Water Department', 'Electricity Board', 'Police Department', 'Environment Department', 'Transport Authority', 'Health Department'];
  
  const statuses = ['reported', 'assigned', 'in_progress', 'resolved', 'closed'];
  const severities = ['low', 'medium', 'high', 'critical'];
  
  const mockIssues = [];
  const now = new Date();
  
  for (let i = 0; i < 100; i++) {
    const createdDate = new Date(now.getTime() - Math.random() * 90 * 24 * 60 * 60 * 1000);
    const status = statuses[Math.floor(Math.random() * statuses.length)];
    const isResolved = ['resolved', 'closed'].includes(status);
    const updatedDate = isResolved 
      ? new Date(createdDate.getTime() + Math.random() * 10 * 24 * 60 * 60 * 1000)
      : createdDate;
    
    mockIssues.push({
      _id: `mock-${i}`,
      title: `Sample Issue ${i + 1}`,
      category: categories[Math.floor(Math.random() * categories.length)],
      department: departments[Math.floor(Math.random() * departments.length)],
      severity: severities[Math.floor(Math.random() * severities.length)],
      status: status,
      createdAt: createdDate.toISOString(),
      updatedAt: updatedDate.toISOString(),
      location: {
        coordinates: [78.4 + Math.random() * 0.2, 17.4 + Math.random() * 0.2]
      }
    });
  }
  
  return mockIssues;
};

const EnhancedAnalytics: React.FC = () => {
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState('last30days');
  const [selectedDepartment, setSelectedDepartment] = useState('all');

  // Define all categories (exactly 8 categories from Report Issue form)
  const allCategories = [
    'Road Issues',
    'Waste Management',
    'Water & Drainage',
    'Electricity',
    'Public Safety',
    'Environment',
    'Transportation',
    'Healthcare'
  ];

  const loadAnalyticsData = async () => {
    setLoading(true);
    try {
      // Try different approaches to fetch issues data
      let allIssues: any[] = [];
      
      try {
        // First try with maximum allowed limit (100 as per backend validation)
        const response = await apiFetch<{
          success: boolean;
          data: { issues: any[] };
        }>('/api/issues?limit=100');

        if (response.success) {
          allIssues = response.data.issues;
        }
      } catch (error) {
        console.log('Failed with limit=100, trying without limit...');
        
        // Try without limit parameter
        try {
          const response = await apiFetch<{
            success: boolean;
            data: { issues: any[] };
          }>('/api/issues');

          if (response.success) {
            allIssues = response.data.issues;
          }
        } catch (error2) {
          console.log('Failed without limit, using mock data...');
          
          // Use mock data if API fails
          allIssues = generateMockData();
        }
      }

      console.log('Loaded issues:', allIssues.length, allIssues);
      
      // TEMPORARY: Force use mock data to test if calculation works
      console.log('TEMPORARY: Using mock data to test calculation');
      const mockData = generateMockData();
      console.log('Generated mock data:', mockData.length, mockData.slice(0, 3));
      const analytics = calculateAnalytics(mockData);
      console.log('Calculated analytics from mock:', analytics);
      setAnalyticsData(analytics);
      toast('Using sample data for testing', { icon: '🧪' });
      
      // Original logic (commented out for testing)
      /*
      if (allIssues.length > 0) {
        const analytics = calculateAnalytics(allIssues);
        console.log('Calculated analytics:', analytics);
        setAnalyticsData(analytics);
        toast.success(`Loaded analytics for ${allIssues.length} issues`);
      } else {
        console.log('No issues found, using mock data');
        // If no data, use mock data
        const mockData = generateMockData();
        console.log('Generated mock data:', mockData.length, mockData);
        const analytics = calculateAnalytics(mockData);
        setAnalyticsData(analytics);
        toast('Using sample data for demonstration', { icon: 'ℹ️' });
      }
      */
    } catch (error: any) {
      toast.error('Failed to load analytics data');
      console.error('Analytics error:', error);
      
      // Fallback to mock data
      const mockData = generateMockData();
      const analytics = calculateAnalytics(mockData);
      setAnalyticsData(analytics);
    } finally {
      setLoading(false);
    }
  };

  const calculateAnalytics = (issues: any[]): AnalyticsData => {
    console.log('calculateAnalytics input:', issues.length, 'issues');
    console.log('Sample issue categories:', issues.slice(0, 5).map(i => i.category));
    console.log('Selected period:', selectedPeriod, 'Selected category:', selectedDepartment);
    
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    
    // Filter issues based on selected period
    let filteredIssues = issues;
    if (selectedPeriod === 'last30days') {
      filteredIssues = issues.filter(issue => new Date(issue.createdAt) >= thirtyDaysAgo);
      console.log('After period filter:', filteredIssues.length, 'issues');
    }

    // Filter by category if selected
    if (selectedDepartment !== 'all') {
      const beforeFilter = filteredIssues.length;
      filteredIssues = filteredIssues.filter(issue => issue.category === selectedDepartment);
      console.log(`Category filter "${selectedDepartment}": ${beforeFilter} -> ${filteredIssues.length} issues`);
    }

    const totalIssues = filteredIssues.length;
    const resolvedIssues = filteredIssues.filter(issue => 
      ['resolved', 'closed'].includes(issue.status)
    ).length;

    // Calculate average resolution time
    const resolvedWithTime = filteredIssues.filter(issue => 
      ['resolved', 'closed'].includes(issue.status) && issue.updatedAt && issue.createdAt
    );
    
    const avgResolutionTime = resolvedWithTime.length > 0 
      ? resolvedWithTime.reduce((sum, issue) => {
          const created = new Date(issue.createdAt).getTime();
          const resolved = new Date(issue.updatedAt).getTime();
          return sum + (resolved - created) / (1000 * 60 * 60 * 24); // days
        }, 0) / resolvedWithTime.length
      : 0;

    // Issues by category
    const issuesByCategory: Record<string, number> = {};
    filteredIssues.forEach(issue => {
      issuesByCategory[issue.category] = (issuesByCategory[issue.category] || 0) + 1;
    });

    // Issues by status
    const issuesByStatus: Record<string, number> = {};
    filteredIssues.forEach(issue => {
      issuesByStatus[issue.status] = (issuesByStatus[issue.status] || 0) + 1;
    });

    // Issues by department
    const issuesByDepartment: Record<string, number> = {};
    filteredIssues.forEach(issue => {
      issuesByDepartment[issue.department] = (issuesByDepartment[issue.department] || 0) + 1;
    });

    // Resolution time by category
    const resolutionTimeByCategory: Record<string, number> = {};
    Object.keys(issuesByCategory).forEach(category => {
      const categoryResolved = resolvedWithTime.filter(issue => issue.category === category);
      if (categoryResolved.length > 0) {
        resolutionTimeByCategory[category] = categoryResolved.reduce((sum, issue) => {
          const created = new Date(issue.createdAt).getTime();
          const resolved = new Date(issue.updatedAt).getTime();
          return sum + (resolved - created) / (1000 * 60 * 60 * 24);
        }, 0) / categoryResolved.length;
      }
    });

    // Monthly trends (last 6 months)
    const monthlyTrends = [];
    for (let i = 5; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthStart = new Date(date.getFullYear(), date.getMonth(), 1);
      const monthEnd = new Date(date.getFullYear(), date.getMonth() + 1, 0);
      
      const monthIssues = issues.filter(issue => {
        const issueDate = new Date(issue.createdAt);
        return issueDate >= monthStart && issueDate <= monthEnd;
      });
      
      const monthResolved = monthIssues.filter(issue => 
        ['resolved', 'closed'].includes(issue.status)
      );
      
      const monthAvgResolution = monthResolved.length > 0
        ? monthResolved.reduce((sum, issue) => {
            if (issue.updatedAt && issue.createdAt) {
              const created = new Date(issue.createdAt).getTime();
              const resolved = new Date(issue.updatedAt).getTime();
              return sum + (resolved - created) / (1000 * 60 * 60 * 24);
            }
            return sum;
          }, 0) / monthResolved.length
        : 0;

      monthlyTrends.push({
        month: date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
        reported: monthIssues.length,
        resolved: monthResolved.length,
        avgResolutionTime: monthAvgResolution
      });
    }

    // Severity distribution
    const severityDistribution: Record<string, number> = {};
    filteredIssues.forEach(issue => {
      severityDistribution[issue.severity] = (severityDistribution[issue.severity] || 0) + 1;
    });

    // Department performance
    const departments = [...new Set(issues.map(issue => issue.department))];
    const departmentPerformance = departments.map(dept => {
      const deptIssues = filteredIssues.filter(issue => issue.department === dept);
      const deptResolved = deptIssues.filter(issue => ['resolved', 'closed'].includes(issue.status));
      const deptResolvedWithTime = deptResolved.filter(issue => issue.updatedAt && issue.createdAt);
      
      const avgTime = deptResolvedWithTime.length > 0
        ? deptResolvedWithTime.reduce((sum, issue) => {
            const created = new Date(issue.createdAt).getTime();
            const resolved = new Date(issue.updatedAt).getTime();
            return sum + (resolved - created) / (1000 * 60 * 60 * 24);
          }, 0) / deptResolvedWithTime.length
        : 0;

      return {
        department: dept,
        totalIssues: deptIssues.length,
        resolvedIssues: deptResolved.length,
        avgResolutionTime: avgTime,
        resolutionRate: deptIssues.length > 0 ? (deptResolved.length / deptIssues.length) * 100 : 0
      };
    });

    return {
      totalIssues,
      resolvedIssues,
      avgResolutionTime,
      issuesByCategory,
      issuesByStatus,
      issuesByDepartment,
      resolutionTimeByCategory,
      monthlyTrends,
      severityDistribution,
      departmentPerformance
    };
  };

  useEffect(() => {
    loadAnalyticsData();
  }, [selectedPeriod, selectedDepartment]);

  // Chart configurations
  const chartOptions = {
    responsive: true,
    plugins: {
      legend: {
        labels: {
          color: '#e5e7eb'
        }
      }
    },
    scales: {
      x: {
        ticks: { color: '#9ca3af' },
        grid: { color: 'rgba(255, 255, 255, 0.1)' }
      },
      y: {
        ticks: { color: '#9ca3af' },
        grid: { color: 'rgba(255, 255, 255, 0.1)' }
      }
    }
  };

  const pieOptions = {
    responsive: true,
    plugins: {
      legend: {
        position: 'right' as const,
        labels: {
          color: '#e5e7eb',
          padding: 20
        }
      }
    }
  };

  if (loading || !analyticsData) {
    return (
      <div className="min-h-screen pt-24 px-6">
        <div className="container mx-auto max-w-7xl">
          <div className="text-center text-gray-400 py-8">
            <Activity className="w-8 h-8 animate-spin mx-auto mb-2" />
            Loading analytics data...
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-24 px-6">
      <div className="container mx-auto max-w-7xl">
        <motion.div 
          initial={{ opacity: 0, y: 20 }} 
          animate={{ opacity: 1, y: 0 }} 
          className="mb-8"
        >
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-3xl font-bold text-white flex items-center gap-2">
                <BarChart3 className="w-7 h-7" />
                Analytics Dashboard
              </h1>
              <p className="text-gray-400 mt-2">
                Comprehensive insights into issue resolution and performance metrics
              </p>
            </div>
            
            <div className="flex gap-4">
              <select
                value={selectedPeriod}
                onChange={(e) => setSelectedPeriod(e.target.value)}
                className="bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-white text-sm"
              >
                <option value="last30days">Last 30 Days</option>
                <option value="last90days">Last 90 Days</option>
                <option value="all">All Time</option>
              </select>
              
              <select
                value={selectedDepartment}
                onChange={(e) => setSelectedDepartment(e.target.value)}
                className="bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-white text-sm min-w-[200px]"
              >
                <option value="all" className="bg-gray-800 text-white">All Categories</option>
                {allCategories.map(category => (
                  <option key={category} value={category} className="bg-gray-800 text-white">
                    {category}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Key Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
            <GlassCard className="p-6">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-blue-500/20 rounded-lg">
                  <Target className="w-6 h-6 text-blue-300" />
                </div>
                <div>
                  <div className="text-2xl font-bold text-white">{analyticsData.totalIssues}</div>
                  <div className="text-sm text-gray-400">Total Issues</div>
                </div>
              </div>
            </GlassCard>

            <GlassCard className="p-6">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-green-500/20 rounded-lg">
                  <CheckCircle className="w-6 h-6 text-green-300" />
                </div>
                <div>
                  <div className="text-2xl font-bold text-white">{analyticsData.resolvedIssues}</div>
                  <div className="text-sm text-gray-400">Resolved Issues</div>
                </div>
              </div>
            </GlassCard>

            <GlassCard className="p-6">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-orange-500/20 rounded-lg">
                  <Clock className="w-6 h-6 text-orange-300" />
                </div>
                <div>
                  <div className="text-2xl font-bold text-white">
                    {analyticsData.avgResolutionTime.toFixed(1)}d
                  </div>
                  <div className="text-sm text-gray-400">Avg Resolution Time</div>
                </div>
              </div>
            </GlassCard>

            <GlassCard className="p-6">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-purple-500/20 rounded-lg">
                  <TrendingUp className="w-6 h-6 text-purple-300" />
                </div>
                <div>
                  <div className="text-2xl font-bold text-white">
                    {((analyticsData.resolvedIssues / analyticsData.totalIssues) * 100).toFixed(1)}%
                  </div>
                  <div className="text-sm text-gray-400">Resolution Rate</div>
                </div>
              </div>
            </GlassCard>
          </div>

          {/* Charts Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            {/* Monthly Trends */}
            <GlassCard className="p-6">
              <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <TrendingUp className="w-5 h-5" />
                Monthly Trends
              </h3>
              <div className="h-80">
                <Line
                  data={{
                    labels: analyticsData.monthlyTrends.map(t => t.month),
                    datasets: [
                      {
                        label: 'Issues Reported',
                        data: analyticsData.monthlyTrends.map(t => t.reported),
                        borderColor: '#3b82f6',
                        backgroundColor: 'rgba(59, 130, 246, 0.1)',
                        tension: 0.4
                      },
                      {
                        label: 'Issues Resolved',
                        data: analyticsData.monthlyTrends.map(t => t.resolved),
                        borderColor: '#10b981',
                        backgroundColor: 'rgba(16, 185, 129, 0.1)',
                        tension: 0.4
                      }
                    ]
                  }}
                  options={chartOptions}
                />
              </div>
            </GlassCard>

            {/* Issues by Category */}
            <GlassCard className="p-6">
              <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <PieChart className="w-5 h-5" />
                Issues by Category
              </h3>
              <div className="h-80">
                <Doughnut
                  data={{
                    labels: Object.keys(analyticsData.issuesByCategory),
                    datasets: [{
                      data: Object.values(analyticsData.issuesByCategory),
                      backgroundColor: [
                        '#3b82f6', '#10b981', '#f59e0b', '#ef4444',
                        '#8b5cf6', '#06b6d4', '#84cc16', '#f97316'
                      ]
                    }]
                  }}
                  options={pieOptions}
                />
              </div>
            </GlassCard>

            {/* Resolution Time by Category */}
            <GlassCard className="p-6">
              <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <Clock className="w-5 h-5" />
                Avg Resolution Time by Category
              </h3>
              <div className="h-80">
                <Bar
                  data={{
                    labels: Object.keys(analyticsData.resolutionTimeByCategory),
                    datasets: [{
                      label: 'Days',
                      data: Object.values(analyticsData.resolutionTimeByCategory),
                      backgroundColor: 'rgba(249, 115, 22, 0.6)',
                      borderColor: '#f97316',
                      borderWidth: 1
                    }]
                  }}
                  options={chartOptions}
                />
              </div>
            </GlassCard>

            {/* Severity Distribution */}
            <GlassCard className="p-6">
              <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5" />
                Severity Distribution
              </h3>
              <div className="h-80">
                <Pie
                  data={{
                    labels: Object.keys(analyticsData.severityDistribution).map(s => s.charAt(0).toUpperCase() + s.slice(1)),
                    datasets: [{
                      data: Object.values(analyticsData.severityDistribution),
                      backgroundColor: ['#ef4444', '#f59e0b', '#3b82f6', '#10b981']
                    }]
                  }}
                  options={pieOptions}
                />
              </div>
            </GlassCard>
          </div>

          {/* Department Performance Table */}
          <GlassCard className="p-6">
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <Users className="w-5 h-5" />
              Department Performance
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-white/10">
                    <th className="text-left text-gray-300 py-3">Department</th>
                    <th className="text-left text-gray-300 py-3">Total Issues</th>
                    <th className="text-left text-gray-300 py-3">Resolved</th>
                    <th className="text-left text-gray-300 py-3">Resolution Rate</th>
                    <th className="text-left text-gray-300 py-3">Avg Time (days)</th>
                  </tr>
                </thead>
                <tbody>
                  {analyticsData.departmentPerformance.map((dept) => (
                    <tr key={dept.department} className="border-b border-white/5">
                      <td className="text-white py-3">{dept.department}</td>
                      <td className="text-gray-300 py-3">{dept.totalIssues}</td>
                      <td className="text-gray-300 py-3">{dept.resolvedIssues}</td>
                      <td className="text-gray-300 py-3">
                        <span className={`px-2 py-1 rounded text-xs ${
                          dept.resolutionRate >= 80 ? 'bg-green-500/20 text-green-300' :
                          dept.resolutionRate >= 60 ? 'bg-yellow-500/20 text-yellow-300' :
                          'bg-red-500/20 text-red-300'
                        }`}>
                          {dept.resolutionRate.toFixed(1)}%
                        </span>
                      </td>
                      <td className="text-gray-300 py-3">{dept.avgResolutionTime.toFixed(1)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </GlassCard>
        </motion.div>
      </div>
    </div>
  );
};

export default EnhancedAnalytics;
