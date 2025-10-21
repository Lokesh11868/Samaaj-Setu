const mongoose = require('mongoose');

const analyticsSchema = new mongoose.Schema({
  date: {
    type: Date,
    required: true,
    index: true
  },
  period: {
    type: String,
    enum: ['daily', 'weekly', 'monthly', 'yearly'],
    required: true
  },
  
  // Issue metrics
  issues: {
    total: {
      type: Number,
      default: 0
    },
    reported: {
      type: Number,
      default: 0
    },
    resolved: {
      type: Number,
      default: 0
    },
    inProgress: {
      type: Number,
      default: 0
    },
    closed: {
      type: Number,
      default: 0
    },
    rejected: {
      type: Number,
      default: 0
    }
  },
  
  // Category breakdown
  categories: {
    'Road Infrastructure': {
      total: { type: Number, default: 0 },
      resolved: { type: Number, default: 0 }
    },
    'Water Supply': {
      total: { type: Number, default: 0 },
      resolved: { type: Number, default: 0 }
    },
    'Waste Management': {
      total: { type: Number, default: 0 },
      resolved: { type: Number, default: 0 }
    },
    'Street Lighting': {
      total: { type: Number, default: 0 },
      resolved: { type: Number, default: 0 }
    },
    'Public Safety': {
      total: { type: Number, default: 0 },
      resolved: { type: Number, default: 0 }
    },
    'Environmental': {
      total: { type: Number, default: 0 },
      resolved: { type: Number, default: 0 }
    },
    'Transportation': {
      total: { type: Number, default: 0 },
      resolved: { type: Number, default: 0 }
    },
    'Healthcare': {
      total: { type: Number, default: 0 },
      resolved: { type: Number, default: 0 }
    },
    'Education': {
      total: { type: Number, default: 0 },
      resolved: { type: Number, default: 0 }
    },
    'Other': {
      total: { type: Number, default: 0 },
      resolved: { type: Number, default: 0 }
    }
  },
  
  // Ward performance
  wardPerformance: [{
    ward: String,
    issues: {
      total: { type: Number, default: 0 },
      resolved: { type: Number, default: 0 }
    },
    resolutionRate: {
      type: Number,
      default: 0
    },
    avgResolutionTime: {
      type: Number,
      default: 0
    }
  }],
  
  // Department performance
  departmentPerformance: [{
    department: String,
    issues: {
      total: { type: Number, default: 0 },
      resolved: { type: Number, default: 0 }
    },
    resolutionRate: {
      type: Number,
      default: 0
    },
    avgResolutionTime: {
      type: Number,
      default: 0
    },
    budgetUtilization: {
      type: Number,
      default: 0
    }
  }],
  
  // User engagement
  userEngagement: {
    activeUsers: {
      type: Number,
      default: 0
    },
    newUsers: {
      type: Number,
      default: 0
    },
    totalReports: {
      type: Number,
      default: 0
    },
    totalVotes: {
      type: Number,
      default: 0
    },
    totalComments: {
      type: Number,
      default: 0
    }
  },
  
  // IoT metrics
  iotMetrics: {
    totalDevices: {
      type: Number,
      default: 0
    },
    onlineDevices: {
      type: Number,
      default: 0
    },
    offlineDevices: {
      type: Number,
      default: 0
    },
    maintenanceDevices: {
      type: Number,
      default: 0
    },
    alertsGenerated: {
      type: Number,
      default: 0
    },
    automatedReports: {
      type: Number,
      default: 0
    }
  },
  
  // Performance metrics
  performance: {
    avgResolutionTime: {
      type: Number,
      default: 0 // in hours
    },
    resolutionRate: {
      type: Number,
      default: 0 // percentage
    },
    citizenSatisfaction: {
      type: Number,
      default: 0 // average rating
    },
    budgetEfficiency: {
      type: Number,
      default: 0 // percentage
    }
  },
  
  // AI metrics
  aiMetrics: {
    totalAnalyses: {
      type: Number,
      default: 0
    },
    avgConfidence: {
      type: Number,
      default: 0
    },
    autoClassifications: {
      type: Number,
      default: 0
    },
    predictionsGenerated: {
      type: Number,
      default: 0
    }
  },
  
  // Environmental impact
  environmentalImpact: {
    co2Saved: {
      type: Number,
      default: 0 // in kg
    },
    energySaved: {
      type: Number,
      default: 0 // in kWh
    },
    wasteReduced: {
      type: Number,
      default: 0 // in kg
    },
    waterSaved: {
      type: Number,
      default: 0 // in liters
    }
  },
  
  // Gamification metrics
  gamification: {
    totalPoints: {
      type: Number,
      default: 0
    },
    badgesAwarded: {
      type: Number,
      default: 0
    },
    activeParticipants: {
      type: Number,
      default: 0
    },
    volunteerHours: {
      type: Number,
      default: 0
    }
  },
  
  // Created timestamp
  createdAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Indexes
analyticsSchema.index({ date: -1, period: 1 });
analyticsSchema.index({ period: 1 });

// Static methods
analyticsSchema.statics.generateDailyAnalytics = async function(date = new Date()) {
  const startOfDay = new Date(date);
  startOfDay.setHours(0, 0, 0, 0);
  
  const endOfDay = new Date(date);
  endOfDay.setHours(23, 59, 59, 999);
  
  // Get issue statistics
  const Issue = mongoose.model('Issue');
  const User = mongoose.model('User');
  const IoTDevice = mongoose.model('IoTDevice');
  
  const issueStats = await Issue.aggregate([
    {
      $match: {
        createdAt: { $gte: startOfDay, $lte: endOfDay }
      }
    },
    {
      $group: {
        _id: null,
        total: { $sum: 1 },
        resolved: {
          $sum: { $cond: [{ $eq: ['$status', 'resolved'] }, 1, 0] }
        },
        inProgress: {
          $sum: { $cond: [{ $eq: ['$status', 'in_progress'] }, 1, 0] }
        },
        reported: {
          $sum: { $cond: [{ $eq: ['$status', 'reported'] }, 1, 0] }
        },
        closed: {
          $sum: { $cond: [{ $eq: ['$status', 'closed'] }, 1, 0] }
        },
        rejected: {
          $sum: { $cond: [{ $eq: ['$status', 'rejected'] }, 1, 0] }
        }
      }
    }
  ]);
  
  const categoryStats = await Issue.aggregate([
    {
      $match: {
        createdAt: { $gte: startOfDay, $lte: endOfDay }
      }
    },
    {
      $group: {
        _id: '$category',
        total: { $sum: 1 },
        resolved: {
          $sum: { $cond: [{ $eq: ['$status', 'resolved'] }, 1, 0] }
        }
      }
    }
  ]);
  
  const userStats = await User.aggregate([
    {
      $match: {
        createdAt: { $gte: startOfDay, $lte: endOfDay }
      }
    },
    {
      $group: {
        _id: null,
        newUsers: { $sum: 1 }
      }
    }
  ]);
  
  const iotStats = await IoTDevice.aggregate([
    {
      $group: {
        _id: null,
        total: { $sum: 1 },
        online: {
          $sum: { $cond: [{ $eq: ['$status', 'online'] }, 1, 0] }
        },
        offline: {
          $sum: { $cond: [{ $eq: ['$status', 'offline'] }, 1, 0] }
        },
        maintenance: {
          $sum: { $cond: [{ $eq: ['$status', 'maintenance'] }, 1, 0] }
        }
      }
    }
  ]);
  
  // Create analytics record
  const analytics = new this({
    date: startOfDay,
    period: 'daily',
    issues: issueStats[0] || {
      total: 0,
      resolved: 0,
      inProgress: 0,
      reported: 0,
      closed: 0,
      rejected: 0
    },
    userEngagement: {
      newUsers: userStats[0]?.newUsers || 0,
      activeUsers: 0, // This would need to be calculated separately
      totalReports: issueStats[0]?.total || 0,
      totalVotes: 0, // This would need to be calculated separately
      totalComments: 0 // This would need to be calculated separately
    },
    iotMetrics: iotStats[0] || {
      totalDevices: 0,
      onlineDevices: 0,
      offlineDevices: 0,
      maintenanceDevices: 0,
      alertsGenerated: 0,
      automatedReports: 0
    }
  });
  
  // Process category statistics
  categoryStats.forEach(stat => {
    if (analytics.categories[stat._id]) {
      analytics.categories[stat._id].total = stat.total;
      analytics.categories[stat._id].resolved = stat.resolved;
    }
  });
  
  return analytics.save();
};

analyticsSchema.statics.getTrends = function(period = 'daily', limit = 30) {
  return this.find({ period })
    .sort({ date: -1 })
    .limit(limit)
    .select('date issues userEngagement iotMetrics performance');
};

analyticsSchema.statics.getPerformanceMetrics = function(startDate, endDate) {
  return this.aggregate([
    {
      $match: {
        date: { $gte: startDate, $lte: endDate }
      }
    },
    {
      $group: {
        _id: null,
        avgResolutionTime: { $avg: '$performance.avgResolutionTime' },
        avgResolutionRate: { $avg: '$performance.resolutionRate' },
        avgSatisfaction: { $avg: '$performance.citizenSatisfaction' },
        avgBudgetEfficiency: { $avg: '$performance.budgetEfficiency' },
        totalIssues: { $sum: '$issues.total' },
        totalResolved: { $sum: '$issues.resolved' },
        totalUsers: { $sum: '$userEngagement.activeUsers' }
      }
    }
  ]);
};

module.exports = mongoose.model('Analytics', analyticsSchema);
