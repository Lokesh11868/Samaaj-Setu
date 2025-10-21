import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { 
  MapPin, 
  Clock, 
  Users,
  TrendingUp,
  AlertCircle,
  CheckCircle,
  Trophy
} from 'lucide-react';
import { GlassCard } from '../components/ui/GlassCard';
import { useT } from '../utils/i18n';

const Dashboard = () => {
  const t = useT();
  const navigate = useNavigate();
  const stats = [
    { 
      title: 'Total Issues', 
      value: '1,248', 
      change: '+12%', 
      icon: AlertCircle,
      color: 'from-blue-500 to-cyan-500'
    },
    { 
      title: 'Resolved', 
      value: '892', 
      change: '+18%', 
      icon: CheckCircle,
      color: 'from-green-500 to-emerald-500'
    },
    { 
      title: 'In Progress', 
      value: '234', 
      change: '-5%', 
      icon: Clock,
      color: 'from-orange-500 to-yellow-500'
    },
    { 
      title: 'Active Citizens', 
      value: '3,567', 
      change: '+25%', 
      icon: Users,
      color: 'from-purple-500 to-pink-500'
    }
  ];

  const recentIssues = [
    { id: 1, title: 'Pothole on Main Street', type: 'Road', priority: 'High', status: 'In Progress', time: '2 hours ago' },
    { id: 2, title: 'Broken Street Light', type: 'Electricity', priority: 'Medium', status: 'Assigned', time: '4 hours ago' },
    { id: 3, title: 'Garbage Collection Missed', type: 'Waste', priority: 'Low', status: 'Reported', time: '6 hours ago' },
    { id: 4, title: 'Water Pipe Burst', type: 'Water', priority: 'Critical', status: 'Resolved', time: '1 day ago' },
    { id: 5, title: 'Traffic Signal Malfunction', type: 'Safety', priority: 'High', status: 'In Progress', time: '2 days ago' }
  ];

  const getPriorityColor = (priority: string) => {
    switch (priority.toLowerCase()) {
      case 'critical': return 'bg-red-500';
      case 'high': return 'bg-orange-500';
      case 'medium': return 'bg-yellow-500';
      case 'low': return 'bg-green-500';
      default: return 'bg-gray-500';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'resolved': return 'text-green-400 bg-green-500/20';
      case 'in progress': return 'text-blue-400 bg-blue-500/20';
      case 'assigned': return 'text-purple-400 bg-purple-500/20';
      case 'reported': return 'text-gray-400 bg-gray-500/20';
      default: return 'text-gray-400 bg-gray-500/20';
    }
  };

  return (
    <div className="min-h-screen pt-24 px-6">
      <div className="container mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent mb-2">
            {t('dashboardOverview')}
          </h1>
          <p className="text-gray-300">{t('dashboardSubtitle')}</p>
        </motion.div>

        {/* Stats Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {stats.map((stat, index) => {
            const Icon = stat.icon;
            return (
              <motion.div
                key={stat.title}
                initial={{ opacity: 0, y: 50 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <GlassCard hoverable>
                  <div className="flex items-center justify-between mb-4">
                    <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${stat.color} flex items-center justify-center`}>
                      <Icon className="w-6 h-6 text-white" />
                    </div>
                    <span className={`text-sm font-medium px-2 py-1 rounded-lg ${
                      stat.change.startsWith('+') ? 'text-green-400 bg-green-500/20' : 'text-red-400 bg-red-500/20'
                    }`}>
                      {stat.change}
                    </span>
                  </div>
                  <h3 className="text-2xl font-bold text-white mb-1">{stat.value}</h3>
                  <p className="text-gray-400 text-sm">{stat.title}</p>
                </GlassCard>
              </motion.div>
            );
          })}
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Recent Issues */}
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            className="lg:col-span-2"
          >
            <GlassCard>
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold text-white">{t('recentIssuesLabel')}</h2>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  className="text-blue-400 hover:text-blue-300 text-sm font-medium"
                >
                  {t('viewAll')}
                </motion.button>
              </div>
              
              <div className="space-y-4">
                {recentIssues.map((issue, index) => (
                  <motion.div
                    key={issue.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className="flex items-center justify-between p-4 bg-white/5 rounded-xl hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center space-x-4">
                      <div className={`w-3 h-3 rounded-full ${getPriorityColor(issue.priority)}`}></div>
                      <div>
                        <h4 className="font-medium text-white">{issue.title}</h4>
                        <div className="flex items-center space-x-2 text-sm text-gray-400">
                          <span>{issue.type}</span>
                          <span>•</span>
                          <span>{issue.time}</span>
                        </div>
                      </div>
                    </div>
                    <span className={`px-3 py-1 rounded-lg text-xs font-medium ${getStatusColor(issue.status)}`}>
                      {issue.status}
                    </span>
                  </motion.div>
                ))}
              </div>
            </GlassCard>
          </motion.div>

          {/* Quick Actions & Analytics */}
          <div className="space-y-8">
            {/* Quick Actions */}
            <motion.div
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
            >
              <GlassCard>
                <h3 className="text-lg font-semibold text-white mb-4">{t('quickActions')}</h3>
                <div className="space-y-3">
                  {[
                    { title: t('reportNewIssue'), icon: AlertCircle, color: 'from-blue-500 to-purple-500', to: '/report' },
                    { title: t('viewMap'), icon: MapPin, color: 'from-green-500 to-blue-500', to: '/map' },
                    { title: t('leaderboard'), icon: Trophy, color: 'from-orange-500 to-red-500', to: '/leaderboard' },
                    { title: t('communityLabel'), icon: Users, color: 'from-purple-500 to-pink-500', to: '/community' }
                  ].map((action) => {
                    const Icon = action.icon;
                    return (
                      <motion.button
                        key={action.title}
                        whileHover={{ scale: 1.02, x: 5 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => navigate(action.to)}
                        className={`w-full p-3 rounded-xl bg-gradient-to-r ${action.color} flex items-center space-x-3 font-medium`}
                      >
                        <Icon className="w-5 h-5" />
                        <span>{action.title}</span>
                      </motion.button>
                    );
                  })}
                </div>
              </GlassCard>
            </motion.div>

            {/* Performance Chart */}
            <motion.div
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
            >
              <GlassCard>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-white">{t('resolutionRate')}</h3>
                  <TrendingUp className="w-5 h-5 text-green-400" />
                </div>
                
                <div className="space-y-4">
                  <div className="text-3xl font-bold text-white">87.5%</div>
                  <div className="text-sm text-gray-400">{t('issuesResolvedThisMonth')}</div>
                  
                  <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: '87.5%' }}
                      transition={{ duration: 2, ease: "easeOut" }}
                      className="h-full bg-gradient-to-r from-green-500 to-blue-500"
                    />
                  </div>
                  
                  <div className="text-sm text-green-400">+15% from last month</div>
                </div>
              </GlassCard>
            </motion.div>

            {/* Department Performance */}
            <motion.div
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.4 }}
            >
              <GlassCard>
                <h3 className="text-lg font-semibold text-white mb-4">{t('topDepartments')}</h3>
                
                <div className="space-y-3">
                  {[
                    { dept: 'Roads & Transport', score: 92, color: 'bg-green-500' },
                    { dept: 'Water & Sanitation', score: 87, color: 'bg-blue-500' },
                    { dept: 'Electricity', score: 81, color: 'bg-yellow-500' },
                    { dept: 'Waste Management', score: 76, color: 'bg-orange-500' }
                  ].map((dept, index) => (
                    <motion.div
                      key={dept.dept}
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.5 + index * 0.1 }}
                      className="flex items-center justify-between"
                    >
                      <div className="flex items-center space-x-3">
                        <div className={`w-3 h-3 rounded-full ${dept.color}`}></div>
                        <span className="text-sm text-gray-300">{dept.dept}</span>
                      </div>
                      <span className="text-white font-medium">{dept.score}%</span>
                    </motion.div>
                  ))}
                </div>
              </GlassCard>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;