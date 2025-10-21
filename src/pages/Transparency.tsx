import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  Download, 
  FileText, 
  BarChart3, 
  
  Users, 
  DollarSign,
  Calendar,
  Eye,
  Shield,
  CheckCircle,
  AlertTriangle,
  Info
} from 'lucide-react';
import { useT } from '../utils/i18n';

const TransparencyPortal: React.FC = () => {
  const t = useT();
  const [selectedYear, setSelectedYear] = useState('2024');
  

  const budgetData = [
    {
      department: 'Public Works',
      allocated: 50000000,
      spent: 42000000,
      utilization: 84,
      issues: 1250,
      resolved: 1100
    },
    {
      department: 'Water Department',
      allocated: 30000000,
      spent: 28000000,
      utilization: 93,
      issues: 890,
      resolved: 820
    },
    {
      department: 'Sanitation',
      allocated: 25000000,
      spent: 22000000,
      utilization: 88,
      issues: 2100,
      resolved: 1950
    },
    {
      department: 'Electricity Board',
      allocated: 40000000,
      spent: 35000000,
      utilization: 87,
      issues: 1800,
      resolved: 1650
    }
  ];

  const publicHearings = [
    {
      id: 1,
      title: 'Budget Allocation for Smart City Infrastructure',
      date: '2024-03-15',
      time: '10:00 AM',
      location: 'City Hall Auditorium',
      status: 'upcoming',
      attendees: 0
    },
    {
      id: 2,
      title: 'Environmental Impact Assessment - Metro Extension',
      date: '2024-02-28',
      time: '2:00 PM',
      location: 'Community Center',
      status: 'completed',
      attendees: 156
    },
    {
      id: 3,
      title: 'Water Supply Improvement Project',
      date: '2024-02-15',
      time: '11:00 AM',
      location: 'Municipal Office',
      status: 'completed',
      attendees: 89
    }
  ];

  const rtiRequests = [
    {
      id: 'RTI-2024-001',
      subject: 'Road Construction Tenders',
      status: 'approved',
      submittedDate: '2024-01-15',
      responseDate: '2024-01-30'
    },
    {
      id: 'RTI-2024-002',
      subject: 'Water Quality Test Results',
      status: 'pending',
      submittedDate: '2024-02-01',
      responseDate: null
    },
    {
      id: 'RTI-2024-003',
      subject: 'Municipal Employee Salaries',
      status: 'approved',
      submittedDate: '2024-01-20',
      responseDate: '2024-02-05'
    }
  ];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved': return 'text-green-400 bg-green-500/20 border-green-500/30';
      case 'pending': return 'text-yellow-400 bg-yellow-500/20 border-yellow-500/30';
      case 'upcoming': return 'text-blue-400 bg-blue-500/20 border-blue-500/30';
      case 'completed': return 'text-green-400 bg-green-500/20 border-green-500/30';
      default: return 'text-gray-400 bg-gray-500/20 border-gray-500/30';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'approved': return <CheckCircle className="w-4 h-4" />;
      case 'pending': return <AlertTriangle className="w-4 h-4" />;
      case 'upcoming': return <Calendar className="w-4 h-4" />;
      case 'completed': return <CheckCircle className="w-4 h-4" />;
      default: return <Info className="w-4 h-4" />;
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
          <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent mb-4 font-display">
            {t('transparencyPortalTitle')}
          </h1>
          <p className="text-gray-400 text-lg">
            {t('transparencyPortalSubtitle')}
          </p>
        </motion.div>

        {/* Key Metrics */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8"
        >
          {[
            {
              icon: <DollarSign className="w-6 h-6" />,
              title: t('totalBudget'),
              value: '₹145 Cr',
              change: '+12%',
              color: 'from-green-500 to-emerald-500'
            },
            {
              icon: <BarChart3 className="w-6 h-6" />,
              title: t('budgetUtilizationLabel'),
              value: '88%',
              change: '+5%',
              color: 'from-blue-500 to-cyan-500'
            },
            {
              icon: <Users className="w-6 h-6" />,
              title: t('publicHearingsLabel'),
              value: '24',
              change: '+3',
              color: 'from-purple-500 to-pink-500'
            },
            {
              icon: <Shield className="w-6 h-6" />,
              title: t('rtiRequestsLabel'),
              value: '156',
              change: '+8%',
              color: 'from-orange-500 to-red-500'
            }
          ].map((metric) => (
            <motion.div
              key={metric.title}
              whileHover={{ y: -5, scale: 1.02 }}
              className="glass-card text-center"
            >
              <div className={`w-12 h-12 bg-gradient-to-r ${metric.color} rounded-full flex items-center justify-center mx-auto mb-4 text-white`}>
                {metric.icon}
              </div>
              <h3 className="text-2xl font-bold text-white mb-1">{metric.value}</h3>
              <p className="text-gray-400 text-sm mb-2">{metric.title}</p>
              <span className="text-green-400 text-xs font-medium">{metric.change}</span>
            </motion.div>
          ))}
        </motion.div>

        {/* Budget Allocation */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="glass-card mb-8"
        >
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-white">{t('budgetAllocationTitle')}</h2>
            <div className="flex items-center space-x-4">
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                className="bg-dark-700 border border-white/20 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-primary-500"
              >
                <option value="2024">2024-25</option>
                <option value="2023">2023-24</option>
                <option value="2022">2022-23</option>
              </select>
              <button className="btn-secondary px-4 py-2 text-sm flex items-center space-x-2">
                <Download className="w-4 h-4" />
                <span>{t('exportData')}</span>
              </button>
            </div>
          </div>

          <div className="space-y-4">
            {budgetData.map((dept) => (
              <motion.div
                key={dept.department}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                
                className="p-4 bg-white/5 rounded-lg border border-white/10"
              >
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-white font-semibold">{dept.department}</h3>
                  <div className="flex items-center space-x-4 text-sm">
                    <span className="text-gray-400">
                      {t('allocatedLabel')}: ₹{(dept.allocated / 10000000).toFixed(1)} Cr
                    </span>
                    <span className="text-gray-400">
                      {t('spentLabel')}: ₹{(dept.spent / 10000000).toFixed(1)} Cr
                    </span>
                    <span className={`font-semibold ${
                      dept.utilization > 90 ? 'text-green-400' :
                      dept.utilization > 80 ? 'text-yellow-400' : 'text-red-400'
                    }`}>
                      {dept.utilization}% {t('utilizedLabel')}
                    </span>
                  </div>
                </div>
                
                <div className="w-full bg-gray-700 rounded-full h-3 mb-3">
                  <div
                    className={`h-3 rounded-full ${
                      dept.utilization > 90 ? 'bg-green-500' :
                      dept.utilization > 80 ? 'bg-yellow-500' : 'bg-red-500'
                    }`}
                    style={{ width: `${dept.utilization}%` }}
                  />
                </div>
                
                <div className="flex items-center justify-between text-sm text-gray-400">
                  <span>{t('issuesLabel')}: {dept.issues} | {t('resolvedLabel')}: {dept.resolved}</span>
                  <span>{t('resolutionRateLabel')}: {Math.round((dept.resolved / dept.issues) * 100)}%</span>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Public Hearings */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="glass-card"
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-white">{t('publicHearingsLabel')}</h2>
              <button className="btn-secondary px-4 py-2 text-sm flex items-center space-x-2">
                <Eye className="w-4 h-4" />
                <span>{t('viewAll')}</span>
              </button>
            </div>

            <div className="space-y-4">
              {publicHearings.map((hearing) => (
                <motion.div
                  key={hearing.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  
                  className="p-4 bg-white/5 rounded-lg border border-white/10"
                >
                  <div className="flex items-start justify-between mb-3">
                    <h3 className="text-white font-semibold text-sm">{hearing.title}</h3>
                    <div className={`px-2 py-1 rounded-full border text-xs flex items-center space-x-1 ${getStatusColor(hearing.status)}`}>
                      {getStatusIcon(hearing.status)}
                      <span className="capitalize">{hearing.status}</span>
                    </div>
                  </div>
                  
                  <div className="space-y-2 text-sm text-gray-400">
                    <div className="flex items-center space-x-2">
                      <Calendar className="w-4 h-4" />
                      <span>{new Date(hearing.date).toLocaleDateString()} at {hearing.time}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <FileText className="w-4 h-4" />
                      <span>{hearing.location}</span>
                    </div>
                    {hearing.attendees > 0 && (
                      <div className="flex items-center space-x-2">
                        <Users className="w-4 h-4" />
                        <span>{hearing.attendees} {t('attendeesLabel')}</span>
                      </div>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>

          {/* RTI Requests */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8 }}
            className="glass-card"
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-white">{t('rtiRequestsLabel')}</h2>
              <button className="btn-primary px-4 py-2 text-sm flex items-center space-x-2">
                <FileText className="w-4 h-4" />
                <span>{t('submitRequest')}</span>
              </button>
            </div>

            <div className="space-y-4">
              {rtiRequests.map((request) => (
                <motion.div
                  key={request.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  
                  className="p-4 bg-white/5 rounded-lg border border-white/10"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h3 className="text-white font-semibold text-sm">{request.subject}</h3>
                      <p className="text-gray-400 text-xs">{request.id}</p>
                    </div>
                    <div className={`px-2 py-1 rounded-full border text-xs flex items-center space-x-1 ${getStatusColor(request.status)}`}>
                      {getStatusIcon(request.status)}
                      <span className="capitalize">{request.status}</span>
                    </div>
                  </div>
                  
                  <div className="space-y-2 text-sm text-gray-400">
                    <div>{t('submittedLabel')}: {new Date(request.submittedDate).toLocaleDateString()}</div>
                    {request.responseDate && (
                      <div>{t('responseLabel')}: {new Date(request.responseDate).toLocaleDateString()}</div>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>

        {/* Open Data Downloads */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.0 }}
          className="glass-card mt-8"
        >
          <h2 className="text-2xl font-bold text-white mb-6">{t('openDataDownloads')}</h2>
          
          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                title: t('datasetBudgetTitle'),
                description: t('datasetBudgetDesc'),
                format: 'CSV, JSON, PDF',
                size: '2.3 MB',
                downloads: 1247
              },
              {
                title: t('datasetIssuesTitle'),
                description: t('datasetIssuesDesc'),
                format: 'CSV, JSON',
                size: '15.7 MB',
                downloads: 892
              },
              {
                title: t('datasetPerformanceTitle'),
                description: t('datasetPerformanceDesc'),
                format: 'CSV, PDF',
                size: '5.1 MB',
                downloads: 634
              }
            ].map((dataset) => (
              <motion.div
                key={dataset.title}
                whileHover={{ y: -5, scale: 1.02 }}
                className="p-6 bg-white/5 rounded-lg border border-white/10 hover:border-white/20 transition-all duration-300"
              >
                <h3 className="text-white font-semibold mb-2">{dataset.title}</h3>
                <p className="text-gray-400 text-sm mb-4">{dataset.description}</p>
                
                <div className="space-y-2 text-sm text-gray-400 mb-4">
                  <div>{t('formatLabel')}: {dataset.format}</div>
                  <div>{t('sizeLabel')}: {dataset.size}</div>
                  <div>{t('downloadsLabel')}: {dataset.downloads}</div>
                </div>
                
                <button className="btn-primary w-full text-sm flex items-center justify-center space-x-2">
                  <Download className="w-4 h-4" />
                  <span>{t('download')}</span>
                </button>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default TransparencyPortal;
