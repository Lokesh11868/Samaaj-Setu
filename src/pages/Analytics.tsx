import { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  Clock,
  DollarSign,
  Users,
  Target,
  Brain
} from 'lucide-react';
import { 
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, AreaChart, Area
} from 'recharts';
import { GlassCard } from '../components/ui/GlassCard';
import { useT } from '../utils/i18n';

const Analytics = () => {
  const t = useT();
  const [timeRange, setTimeRange] = useState('7d');
  
  const issuesByCategory = [
    { name: 'Roads', value: 35, color: '#3B82F6' },
    { name: 'Waste', value: 28, color: '#10B981' },
    { name: 'Water', value: 18, color: '#F59E0B' },
    { name: 'Electricity', value: 12, color: '#EF4444' },
    { name: 'Safety', value: 7, color: '#8B5CF6' }
  ];

  const resolutionTrend = [
    { month: 'Jan', resolved: 156, pending: 34, new: 180 },
    { month: 'Feb', resolved: 189, pending: 28, new: 200 },
    { month: 'Mar', resolved: 245, pending: 32, new: 220 },
    { month: 'Apr', resolved: 298, pending: 25, new: 250 },
    { month: 'May', resolved: 334, pending: 18, new: 280 },
    { month: 'Jun', resolved: 367, pending: 15, new: 310 }
  ];

  const departmentPerformance = [
    { department: 'PWD', efficiency: 87, avgTime: 3.2, budget: 85 },
    { department: 'Water Dept', efficiency: 92, avgTime: 2.8, budget: 78 },
    { department: 'Electricity', efficiency: 89, avgTime: 2.5, budget: 90 },
    { department: 'Sanitation', efficiency: 76, avgTime: 4.1, budget: 67 },
    { department: 'Traffic', efficiency: 94, avgTime: 1.9, budget: 95 }
  ];

  const predictiveInsights = [
    {
      title: 'Monsoon Impact Prediction',
      description: 'Expected 40% increase in drainage issues in July-August',
      confidence: 87,
      action: 'Deploy preventive maintenance teams',
      priority: 'high'
    },
    {
      title: 'Budget Optimization',
      description: 'Reallocate ₹2.3L from low-activity zones to high-demand areas',
      confidence: 92,
      action: 'Adjust budget allocation',
      priority: 'medium'
    },
    {
      title: 'Citizen Engagement Trend',
      description: 'Community participation up 45% in areas with gamification',
      confidence: 79,
      action: 'Expand gamification features',
      priority: 'low'
    }
  ];

  const kpiMetrics = [
    { 
      title: 'Overall Efficiency', 
      value: '87.3%', 
      change: '+5.2%', 
      icon: Target,
      color: 'from-green-500 to-emerald-500'
    },
    { 
      title: 'Avg Resolution Time', 
      value: '3.1 days', 
      change: '-12%', 
      icon: Clock,
      color: 'from-blue-500 to-cyan-500'
    },
    { 
      title: 'Citizen Satisfaction', 
      value: '4.6/5', 
      change: '+8.5%', 
      icon: Users,
      color: 'from-purple-500 to-pink-500'
    },
    { 
      title: 'Cost per Issue', 
      value: '₹1,847', 
      change: '-18%', 
      icon: DollarSign,
      color: 'from-orange-500 to-red-500'
    }
  ];

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'border-red-500/50 bg-red-500/10 text-red-400';
      case 'medium': return 'border-yellow-500/50 bg-yellow-500/10 text-yellow-400';
      case 'low': return 'border-green-500/50 bg-green-500/10 text-green-400';
      default: return 'border-gray-500/50 bg-gray-500/10 text-gray-400';
    }
  };

  return (
    <div className="min-h-screen pt-24 px-6">
      <div className="container mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex justify-between items-start mb-8"
        >
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent mb-2">
              {t('analyticsDashboard')}
            </h1>
            <p className="text-gray-300">{t('analyticsSubtitle')}</p>
          </div>
          
          <div className="flex gap-2">
            {['24h', '7d', '30d', '90d'].map((range) => (
              <motion.button
                key={range}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setTimeRange(range)}
                className={`px-4 py-2 rounded-lg font-medium transition-all ${
                  timeRange === range
                    ? 'bg-blue-500/20 text-blue-400'
                    : 'bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white'
                }`}
              >
                {range}
              </motion.button>
            ))}
          </div>
        </motion.div>

        {/* KPI Metrics */}
        <div className="grid md:grid-cols-4 gap-6 mb-8">
          {kpiMetrics.map((metric, index) => {
            const Icon = metric.icon;
            return (
              <motion.div
                key={metric.title}
                initial={{ opacity: 0, y: 50 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <GlassCard hoverable>
                  <div className="flex items-center justify-between mb-4">
                    <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${metric.color} flex items-center justify-center`}>
                      <Icon className="w-6 h-6 text-white" />
                    </div>
                    <span className={`text-sm font-medium px-3 py-1 rounded-lg ${
                      metric.change.startsWith('+') || metric.change.includes('-') && metric.title.includes('Time')
                        ? 'text-green-400 bg-green-500/20' 
                        : 'text-red-400 bg-red-500/20'
                    }`}>
                      {metric.change}
                    </span>
                  </div>
                  <div className="text-2xl font-bold text-white mb-1">{metric.value}</div>
                  <div className="text-gray-400 text-sm">{metric.title}</div>
                </GlassCard>
              </motion.div>
            );
          })}
        </div>

        <div className="grid lg:grid-cols-3 gap-8 mb-8">
          {/* Resolution Trend Chart */}
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            className="lg:col-span-2"
          >
            <GlassCard>
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-semibold text-white">{t('resolutionTrends')}</h3>
                <div className="flex items-center space-x-4 text-sm">
                  <div className="flex items-center space-x-2">
                    <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                    <span className="text-gray-300">{t('resolvedLabel')}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
                    <span className="text-gray-300">{t('pendingLabel')}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                    <span className="text-gray-300">{t('newLabel')}</span>
                  </div>
                </div>
              </div>
              
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={resolutionTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                  <XAxis dataKey="month" stroke="#9CA3AF" />
                  <YAxis stroke="#9CA3AF" />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: '#1F2937', 
                      border: '1px solid #374151',
                      borderRadius: '8px',
                      color: '#fff'
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="resolved"
                    stackId="1"
                    stroke="#10B981"
                    fill="#10B981"
                    fillOpacity={0.3}
                  />
                  <Area
                    type="monotone"
                    dataKey="pending"
                    stackId="1"
                    stroke="#F59E0B"
                    fill="#F59E0B"
                    fillOpacity={0.3}
                  />
                  <Area
                    type="monotone"
                    dataKey="new"
                    stackId="1"
                    stroke="#3B82F6"
                    fill="#3B82F6"
                    fillOpacity={0.3}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </GlassCard>
          </motion.div>

          {/* Issue Distribution */}
          <motion.div
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
          >
            <GlassCard>
              <h3 className="text-xl font-semibold text-white mb-6">{t('issueDistribution')}</h3>
              
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={issuesByCategory}
                    cx="50%"
                    cy="50%"
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="value"
                    label={({ name, value }) => `${name}: ${value}%`}
                    labelLine={false}
                  >
                    {issuesByCategory.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </GlassCard>
          </motion.div>
        </div>

        <div className="grid lg:grid-cols-2 gap-8 mb-8">
          {/* Department Performance */}
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <GlassCard>
              <h3 className="text-xl font-semibold text-white mb-6">{t('departmentPerformance')}</h3>
              
              <div className="space-y-4">
                {departmentPerformance.map((dept, index) => (
                  <motion.div
                    key={dept.department}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className="p-4 bg-white/5 rounded-xl"
                  >
                    <div className="flex justify-between items-center mb-3">
                      <h4 className="font-semibold text-white">{dept.department}</h4>
                      <div className="text-right">
                        <div className="text-green-400 font-semibold">{dept.efficiency}%</div>
                        <div className="text-xs text-gray-400">Efficiency</div>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-3 gap-4 text-sm">
                      <div>
                        <div className="text-gray-400">Avg Time</div>
                        <div className="text-white font-medium">{dept.avgTime} days</div>
                      </div>
                      <div>
                        <div className="text-gray-400">Budget Used</div>
                        <div className="text-white font-medium">{dept.budget}%</div>
                      </div>
                      <div className="text-right">
                        <div className="w-full bg-gray-700 rounded-full h-2">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${dept.efficiency}%` }}
                            className="bg-gradient-to-r from-green-500 to-blue-500 h-2 rounded-full"
                            transition={{ duration: 1, delay: index * 0.2 }}
                          />
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </GlassCard>
          </motion.div>

          {/* AI Predictions */}
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <GlassCard>
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-semibold text-white">{t('aiPredictions')}</h3>
                <Brain className="w-6 h-6 text-purple-400" />
              </div>
              
              <div className="space-y-4">
                {predictiveInsights.map((insight, index) => (
                  <motion.div
                    key={insight.title}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className={`p-4 rounded-xl border ${getPriorityColor(insight.priority)}`}
                  >
                    <div className="flex justify-between items-start mb-3">
                      <h4 className="font-semibold text-white">{insight.title}</h4>
                      <span className="text-xs px-2 py-1 bg-white/10 rounded-full">
                        {insight.confidence}%
                      </span>
                    </div>
                    
                    <p className="text-gray-300 text-sm mb-3 leading-relaxed">
                      {insight.description}
                    </p>
                    
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-gray-400">
                        {insight.action}
                      </span>
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        className="px-3 py-1 bg-blue-500/20 text-blue-400 rounded-lg text-xs font-medium hover:bg-blue-500/30 transition-colors"
                      >
                        {t('apply')}
                      </motion.button>
                    </div>
                  </motion.div>
                ))}
              </div>
            </GlassCard>
          </motion.div>
        </div>

        {/* Real-time Activity Feed */}
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <GlassCard>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-semibold text-white">{t('realTimeActivity')}</h3>
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                <span className="text-sm text-gray-400">{t('live')}</span>
              </div>
            </div>
            
            <div className="space-y-3">
              {[
                { time: '2 min ago', action: 'Issue resolved', location: 'Sector 15, Noida', type: 'success' },
                { time: '5 min ago', action: 'New pothole reported', location: 'MG Road, Delhi', type: 'warning' },
                { time: '8 min ago', action: 'Waste collection completed', location: 'JP Nagar, Bangalore', type: 'success' },
                { time: '12 min ago', action: 'Street light maintenance', location: 'Bandra, Mumbai', type: 'info' },
                { time: '15 min ago', action: 'Water issue escalated', location: 'Anna Nagar, Chennai', type: 'error' }
              ].map((activity, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="flex items-center justify-between p-3 bg-white/5 rounded-lg hover:bg-white/10 transition-colors"
                >
                  <div className="flex items-center space-x-3">
                    <div className={`w-3 h-3 rounded-full ${
                      activity.type === 'success' ? 'bg-green-500' :
                      activity.type === 'warning' ? 'bg-yellow-500' :
                      activity.type === 'error' ? 'bg-red-500' : 'bg-blue-500'
                    }`}></div>
                    <div>
                      <div className="text-white font-medium">{activity.action}</div>
                      <div className="text-sm text-gray-400">{activity.location}</div>
                    </div>
                  </div>
                  <div className="text-sm text-gray-400">{activity.time}</div>
                </motion.div>
              ))}
            </div>
          </GlassCard>
        </motion.div>
      </div>
    </div>
  );
};

export default Analytics;