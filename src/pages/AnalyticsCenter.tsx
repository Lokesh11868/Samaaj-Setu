import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  BarChart3, 
  TrendingUp, 
  TrendingDown, 
  Users, 
  MapPin, 
  Clock,
  Target,
  Award,
  AlertTriangle,
  CheckCircle,
  Calendar,
  Filter,
  Download
} from 'lucide-react';

const AnalyticsCenter: React.FC = () => {
  const [selectedPeriod, setSelectedPeriod] = useState('monthly');
  const [selectedDepartment, setSelectedDepartment] = useState('all');

  const performanceMetrics = [
    {
      department: 'Public Works',
      issuesReported: 1250,
      issuesResolved: 1100,
      avgResolutionTime: 3.2,
      citizenSatisfaction: 4.2,
      budgetUtilization: 84,
      trend: 'up'
    },
    {
      department: 'Water Department',
      issuesReported: 890,
      issuesResolved: 820,
      avgResolutionTime: 2.8,
      citizenSatisfaction: 4.5,
      budgetUtilization: 93,
      trend: 'up'
    },
    {
      department: 'Sanitation',
      issuesReported: 2100,
      issuesResolved: 1950,
      avgResolutionTime: 1.5,
      citizenSatisfaction: 4.1,
      budgetUtilization: 88,
      trend: 'stable'
    },
    {
      department: 'Electricity Board',
      issuesReported: 1800,
      issuesResolved: 1650,
      avgResolutionTime: 4.1,
      citizenSatisfaction: 3.8,
      budgetUtilization: 87,
      trend: 'down'
    }
  ];

  const wardPerformance = [
    { ward: 'Ward 1', issues: 245, resolved: 220, satisfaction: 4.3, population: 15000 },
    { ward: 'Ward 2', issues: 189, resolved: 175, satisfaction: 4.1, population: 12000 },
    { ward: 'Ward 3', issues: 312, resolved: 285, satisfaction: 4.0, population: 18000 },
    { ward: 'Ward 4', issues: 156, resolved: 145, satisfaction: 4.4, population: 10000 },
    { ward: 'Ward 5', issues: 278, resolved: 250, satisfaction: 3.9, population: 16000 }
  ];

  const monthlyTrends = [
    { month: 'Jan', issues: 1200, resolved: 1100, satisfaction: 4.1 },
    { month: 'Feb', issues: 1350, resolved: 1250, satisfaction: 4.2 },
    { month: 'Mar', issues: 1180, resolved: 1080, satisfaction: 4.0 },
    { month: 'Apr', issues: 1420, resolved: 1300, satisfaction: 4.3 },
    { month: 'May', issues: 1580, resolved: 1450, satisfaction: 4.1 },
    { month: 'Jun', issues: 1650, resolved: 1520, satisfaction: 4.2 }
  ];

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'up': return <TrendingUp className="w-4 h-4 text-green-400" />;
      case 'down': return <TrendingDown className="w-4 h-4 text-red-400" />;
      default: return <div className="w-4 h-4 bg-gray-400 rounded-full" />;
    }
  };

  const getTrendColor = (trend: string) => {
    switch (trend) {
      case 'up': return 'text-green-400';
      case 'down': return 'text-red-400';
      default: return 'text-gray-400';
    }
  };

  return (
    <div className="min-h-screen pt-20 px-6">
      <div className="container mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-4xl font-bold text-white mb-4 font-display">
            Analytics Center
          </h1>
          <p className="text-gray-400 text-lg">
            AI-powered insights, performance metrics, and predictive analytics
          </p>
        </motion.div>

        {/* Key Performance Indicators */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8"
        >
          {[
            {
              icon: <Target className="w-6 h-6" />,
              title: 'Resolution Rate',
              value: '89.2%',
              change: '+3.1%',
              color: 'from-green-500 to-emerald-500',
              trend: 'up'
            },
            {
              icon: <Clock className="w-6 h-6" />,
              title: 'Avg Resolution Time',
              value: '2.8 days',
              change: '-0.5 days',
              color: 'from-blue-500 to-cyan-500',
              trend: 'up'
            },
            {
              icon: <Users className="w-6 h-6" />,
              title: 'Citizen Satisfaction',
              value: '4.2/5',
              change: '+0.2',
              color: 'from-purple-500 to-pink-500',
              trend: 'up'
            },
            {
              icon: <BarChart3 className="w-6 h-6" />,
              title: 'Budget Efficiency',
              value: '88.5%',
              change: '+2.3%',
              color: 'from-orange-500 to-red-500',
              trend: 'up'
            }
          ].map((kpi, index) => (
            <motion.div
              key={kpi.title}
              whileHover={{ y: -5, scale: 1.02 }}
              className="glass-card text-center"
            >
              <div className={`w-12 h-12 bg-gradient-to-r ${kpi.color} rounded-full flex items-center justify-center mx-auto mb-4 text-white`}>
                {kpi.icon}
              </div>
              <h3 className="text-2xl font-bold text-white mb-1">{kpi.value}</h3>
              <p className="text-gray-400 text-sm mb-2">{kpi.title}</p>
              <div className={`flex items-center justify-center space-x-1 ${getTrendColor(kpi.trend)}`}>
                {getTrendIcon(kpi.trend)}
                <span className="text-xs font-medium">{kpi.change}</span>
              </div>
            </motion.div>
          ))}
        </motion.div>

        {/* Department Performance */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="glass-card mb-8"
        >
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-white">Department Performance</h2>
            <div className="flex items-center space-x-4">
              <select
                value={selectedPeriod}
                onChange={(e) => setSelectedPeriod(e.target.value)}
                className="bg-dark-700 border border-white/20 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-primary-500"
              >
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
                <option value="quarterly">Quarterly</option>
                <option value="yearly">Yearly</option>
              </select>
              <button className="btn-secondary px-4 py-2 text-sm flex items-center space-x-2">
                <Download className="w-4 h-4" />
                <span>Export</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/10">
                  <th className="text-left py-3 px-4 text-gray-400 font-medium">Department</th>
                  <th className="text-left py-3 px-4 text-gray-400 font-medium">Issues</th>
                  <th className="text-left py-3 px-4 text-gray-400 font-medium">Resolved</th>
                  <th className="text-left py-3 px-4 text-gray-400 font-medium">Resolution Time</th>
                  <th className="text-left py-3 px-4 text-gray-400 font-medium">Satisfaction</th>
                  <th className="text-left py-3 px-4 text-gray-400 font-medium">Budget</th>
                  <th className="text-left py-3 px-4 text-gray-400 font-medium">Trend</th>
                </tr>
              </thead>
              <tbody>
                {performanceMetrics.map((dept, index) => (
                  <motion.tr
                    key={dept.department}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className="border-b border-white/5 hover:bg-white/5 transition-colors"
                  >
                    <td className="py-4 px-4 text-white font-medium">{dept.department}</td>
                    <td className="py-4 px-4 text-gray-300">{dept.issuesReported.toLocaleString()}</td>
                    <td className="py-4 px-4 text-gray-300">{dept.issuesResolved.toLocaleString()}</td>
                    <td className="py-4 px-4 text-gray-300">{dept.avgResolutionTime} days</td>
                    <td className="py-4 px-4">
                      <div className="flex items-center space-x-2">
                        <span className="text-gray-300">{dept.citizenSatisfaction}/5</span>
                        <div className="flex space-x-1">
                          {[...Array(5)].map((_, i) => (
                            <div
                              key={i}
                              className={`w-2 h-2 rounded-full ${
                                i < Math.floor(dept.citizenSatisfaction) ? 'bg-yellow-400' : 'bg-gray-600'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex items-center space-x-2">
                        <div className="w-16 bg-gray-700 rounded-full h-2">
                          <div
                            className={`h-2 rounded-full ${
                              dept.budgetUtilization > 90 ? 'bg-green-500' :
                              dept.budgetUtilization > 80 ? 'bg-yellow-500' : 'bg-red-500'
                            }`}
                            style={{ width: `${dept.budgetUtilization}%` }}
                          />
                        </div>
                        <span className="text-gray-300 text-sm">{dept.budgetUtilization}%</span>
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <div className={`flex items-center space-x-1 ${getTrendColor(dept.trend)}`}>
                        {getTrendIcon(dept.trend)}
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Ward Performance */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="glass-card"
          >
            <h2 className="text-xl font-bold text-white mb-6">Ward-wise Performance</h2>
            
            <div className="space-y-4">
              {wardPerformance.map((ward, index) => (
                <motion.div
                  key={ward.ward}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="p-4 bg-white/5 rounded-lg border border-white/10"
                >
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-white font-semibold">{ward.ward}</h3>
                    <div className="flex items-center space-x-2">
                      <div className="flex space-x-1">
                        {[...Array(5)].map((_, i) => (
                          <div
                            key={i}
                            className={`w-2 h-2 rounded-full ${
                              i < Math.floor(ward.satisfaction) ? 'bg-yellow-400' : 'bg-gray-600'
                            }`}
                          />
                        ))}
                      </div>
                      <span className="text-gray-400 text-sm">{ward.satisfaction}/5</span>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-3 gap-4 text-sm">
                    <div>
                      <div className="text-gray-400">Issues</div>
                      <div className="text-white font-semibold">{ward.issues}</div>
                    </div>
                    <div>
                      <div className="text-gray-400">Resolved</div>
                      <div className="text-white font-semibold">{ward.resolved}</div>
                    </div>
                    <div>
                      <div className="text-gray-400">Population</div>
                      <div className="text-white font-semibold">{ward.population.toLocaleString()}</div>
                    </div>
                  </div>
                  
                  <div className="mt-3">
                    <div className="flex justify-between text-xs text-gray-400 mb-1">
                      <span>Resolution Rate</span>
                      <span>{Math.round((ward.resolved / ward.issues) * 100)}%</span>
                    </div>
                    <div className="w-full bg-gray-700 rounded-full h-2">
                      <div
                        className="bg-gradient-to-r from-primary-500 to-secondary-500 h-2 rounded-full"
                        style={{ width: `${(ward.resolved / ward.issues) * 100}%` }}
                      />
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>

          {/* Monthly Trends */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8 }}
            className="glass-card"
          >
            <h2 className="text-xl font-bold text-white mb-6">Monthly Trends</h2>
            
            <div className="space-y-4">
              {monthlyTrends.map((month, index) => (
                <motion.div
                  key={month.month}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="p-4 bg-white/5 rounded-lg border border-white/10"
                >
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-white font-semibold">{month.month}</h3>
                    <div className="flex items-center space-x-2">
                      <div className="flex space-x-1">
                        {[...Array(5)].map((_, i) => (
                          <div
                            key={i}
                            className={`w-2 h-2 rounded-full ${
                              i < Math.floor(month.satisfaction) ? 'bg-yellow-400' : 'bg-gray-600'
                            }`}
                          />
                        ))}
                      </div>
                      <span className="text-gray-400 text-sm">{month.satisfaction}/5</span>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4 text-sm mb-3">
                    <div>
                      <div className="text-gray-400">Issues Reported</div>
                      <div className="text-white font-semibold">{month.issues}</div>
                    </div>
                    <div>
                      <div className="text-gray-400">Issues Resolved</div>
                      <div className="text-white font-semibold">{month.resolved}</div>
                    </div>
                  </div>
                  
                  <div className="flex justify-between text-xs text-gray-400 mb-1">
                    <span>Resolution Rate</span>
                    <span>{Math.round((month.resolved / month.issues) * 100)}%</span>
                  </div>
                  <div className="w-full bg-gray-700 rounded-full h-2">
                    <div
                      className="bg-gradient-to-r from-accent-500 to-primary-500 h-2 rounded-full"
                      style={{ width: `${(month.resolved / month.issues) * 100}%` }}
                    />
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>

        {/* AI Insights */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.0 }}
          className="glass-card mt-8"
        >
          <h2 className="text-2xl font-bold text-white mb-6">AI-Powered Insights</h2>
          
          <div className="grid md:grid-cols-2 gap-6">
            <div className="p-6 bg-gradient-to-br from-primary-500/10 to-secondary-500/10 rounded-lg border border-primary-500/20">
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-10 h-10 bg-gradient-to-r from-primary-500 to-secondary-500 rounded-full flex items-center justify-center">
                  <TrendingUp className="w-5 h-5 text-white" />
                </div>
                <h3 className="text-white font-semibold">Predictive Analysis</h3>
              </div>
              <p className="text-gray-300 text-sm mb-4">
                Based on historical data, we predict a 15% increase in road-related issues during monsoon season (June-September).
              </p>
              <div className="flex items-center space-x-2 text-primary-400 text-sm">
                <AlertTriangle className="w-4 h-4" />
                <span>Recommendation: Pre-position maintenance teams</span>
              </div>
            </div>
            
            <div className="p-6 bg-gradient-to-br from-accent-500/10 to-orange-500/10 rounded-lg border border-accent-500/20">
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-10 h-10 bg-gradient-to-r from-accent-500 to-orange-500 rounded-full flex items-center justify-center">
                  <Target className="w-5 h-5 text-white" />
                </div>
                <h3 className="text-white font-semibold">Optimization Opportunities</h3>
              </div>
              <p className="text-gray-300 text-sm mb-4">
                Ward 3 shows 20% higher resolution times. Consider resource reallocation and process optimization.
              </p>
              <div className="flex items-center space-x-2 text-accent-400 text-sm">
                <CheckCircle className="w-4 h-4" />
                <span>Potential 30% efficiency improvement</span>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default AnalyticsCenter;
