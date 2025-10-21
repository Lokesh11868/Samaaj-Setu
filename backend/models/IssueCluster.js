const mongoose = require('mongoose');

const IssueClusterSchema = new mongoose.Schema({
  clusterId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  volumeToken: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  areaCode: {
    type: String,
    required: true,
    index: true
  },
  center: {
    type: {
      type: String,
      enum: ['Point'],
      required: true
    },
    coordinates: {
      type: [Number], // [longitude, latitude]
      required: true,
      index: '2dsphere'
    }
  },
  radius: {
    type: Number,
    required: true,
    default: 4 // kilometers
  },
  issueCount: {
    type: Number,
    required: true,
    min: 1
  },
  issues: [{
    issueId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Issue',
      required: true
    },
    distanceFromCenter: {
      type: Number, // in kilometers
      required: true
    }
  }],
  dominantCategory: {
    type: String,
    required: true,
    enum: [
      'Road Infrastructure', 'Water Supply', 'Waste Management',
      'Street Lighting', 'Public Safety', 'Environmental',
      'Transportation', 'Healthcare', 'Education', 'Other'
    ]
  },
  categoryBreakdown: {
    type: Map,
    of: Number, // category name -> count
    default: {}
  },
  departmentGroups: {
    type: Map,
    of: [mongoose.Schema.Types.ObjectId], // department name -> array of issue IDs
    default: {}
  },
  priorityScore: {
    type: Number,
    required: true,
    min: 0,
    index: true
  },
  status: {
    type: String,
    enum: ['active', 'resolved', 'archived'],
    default: 'active',
    index: true
  },
  assignedDepartments: [{
    department: {
      type: String,
      required: true
    },
    assignedAt: {
      type: Date,
      default: Date.now
    },
    assignedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  }],
  metadata: {
    averageSeverity: String,
    oldestIssueDate: Date,
    newestIssueDate: Date,
    resolvedCount: {
      type: Number,
      default: 0
    },
    pendingCount: {
      type: Number,
      default: 0
    }
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for efficient querying
IssueClusterSchema.index({ center: '2dsphere' });
IssueClusterSchema.index({ priorityScore: -1 });
IssueClusterSchema.index({ issueCount: -1 });
IssueClusterSchema.index({ dominantCategory: 1, status: 1 });
IssueClusterSchema.index({ createdAt: -1 });

// Virtual for completion percentage
IssueClusterSchema.virtual('completionPercentage').get(function() {
  if (this.issueCount === 0) return 0;
  return Math.round((this.metadata.resolvedCount / this.issueCount) * 100);
});

// Virtual for urgency level
IssueClusterSchema.virtual('urgencyLevel').get(function() {
  if (this.priorityScore >= 200) return 'critical';
  if (this.priorityScore >= 100) return 'high';
  if (this.priorityScore >= 50) return 'medium';
  return 'low';
});

// Method to update cluster statistics
IssueClusterSchema.methods.updateMetadata = async function() {
  const Issue = mongoose.model('Issue');
  const issueIds = this.issues.map(item => item.issueId);
  
  const issues = await Issue.find({ _id: { $in: issueIds } })
    .select('severity status createdAt');
  
  if (issues.length === 0) return;
  
  // Calculate metadata
  const severityScores = { low: 1, medium: 2, high: 3, critical: 4 };
  const avgSeverityScore = issues.reduce((sum, issue) => 
    sum + (severityScores[issue.severity] || 1), 0) / issues.length;
  
  let averageSeverity = 'low';
  if (avgSeverityScore >= 3.5) averageSeverity = 'critical';
  else if (avgSeverityScore >= 2.5) averageSeverity = 'high';
  else if (avgSeverityScore >= 1.5) averageSeverity = 'medium';
  
  const dates = issues.map(issue => new Date(issue.createdAt));
  const resolvedCount = issues.filter(issue => 
    ['resolved', 'closed'].includes(issue.status)).length;
  const pendingCount = issues.filter(issue => 
    ['reported', 'assigned', 'in_progress'].includes(issue.status)).length;
  
  this.metadata = {
    averageSeverity,
    oldestIssueDate: new Date(Math.min(...dates)),
    newestIssueDate: new Date(Math.max(...dates)),
    resolvedCount,
    pendingCount
  };
  
  // Update cluster status based on resolution
  if (resolvedCount === issues.length) {
    this.status = 'resolved';
  } else if (resolvedCount === 0) {
    this.status = 'active';
  } else {
    this.status = 'active'; // Partially resolved
  }
  
  await this.save();
};

// Static method to find clusters near a location
IssueClusterSchema.statics.findNearLocation = function(lat, lng, maxDistance = 10000) {
  return this.find({
    center: {
      $near: {
        $geometry: {
          type: 'Point',
          coordinates: [lng, lat]
        },
        $maxDistance: maxDistance // meters
      }
    },
    status: 'active'
  });
};

// Static method to get high priority clusters
IssueClusterSchema.statics.getHighPriorityClusters = function(limit = 10) {
  return this.find({ status: 'active' })
    .sort({ priorityScore: -1 })
    .limit(limit)
    .populate('issues.issueId', 'title category severity status');
};

module.exports = mongoose.model('IssueCluster', IssueClusterSchema);
