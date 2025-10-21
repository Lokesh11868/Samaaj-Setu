const mongoose = require('mongoose');

const issueSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Title is required'],
    trim: true,
    maxlength: [200, 'Title cannot exceed 200 characters']
  },
  description: {
    type: String,
    required: [true, 'Description is required'],
    trim: true,
    maxlength: [2000, 'Description cannot exceed 2000 characters']
  },
  category: {
    type: String,
    required: [true, 'Category is required'],
    enum: [
      'Road Infrastructure', 'Water Supply', 'Waste Management',
      'Street Lighting', 'Public Safety', 'Environmental',
      'Transportation', 'Healthcare', 'Education', 'Other'
    ]
  },
  subcategory: {
    type: String,
    required: [true, 'Subcategory is required']
  },
  severity: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical'],
    default: 'medium'
  },
  status: {
    type: String,
    enum: ['reported', 'assigned', 'in_progress', 'resolved', 'closed', 'rejected'],
    default: 'reported',
    index: true
  },
  citizenTicketId: {
    type: String,
    unique: true,
    sparse: true,
    trim: true,
    index: true
  },
  issueTicketId: {
    type: String,
    unique: true,
    sparse: true,
    trim: true,
    index: true
  },
  priority: {
    type: Number,
    min: 1,
    max: 5,
    default: 3
  },
  
  // Location
  location: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point'
    },
    coordinates: {
      type: [Number], // [longitude, latitude]
      required: [true, 'Coordinates are required']
    },
    address: {
      type: String
    },
    ward: {
      type: String
    },
    city: {
      type: String
    },
    state: {
      type: String
    },
    pincode: {
      type: String
    }
  },
  
  // Media
  images: [{
    url: String,
    publicId: String,
    caption: String,
    uploadedAt: {
      type: Date,
      default: Date.now
    }
  }],
  videos: [{
    url: String,
    publicId: String,
    caption: String,
    uploadedAt: {
      type: Date,
      default: Date.now
    }
  }],
  
  // Reporter information
  reporter: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Reporter is required']
  },
  // Denormalized reporter snapshot (for faster reads and historical accuracy)
  reporterName: {
    type: String,
    trim: true
  },
  reporterEmail: {
    type: String,
    lowercase: true,
    trim: true
  },
  // Explicit user email field (alias to reporterEmail for convenience in queries)
  userEmail: {
    type: String,
    lowercase: true,
    trim: true
  },
  isAnonymous: {
    type: Boolean,
    default: false
  },
  
  // Assignment
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  department: {
    type: String,
    required: [true, 'Department is required']
  },
  
  // AI Analysis
  aiAnalysis: {
    category: String,
    confidence: {
      type: Number,
      min: 0,
      max: 1
    },
    suggestedActions: [String],
    estimatedCost: Number,
    estimatedTime: String,
    severityScore: Number,
    processedAt: Date
  },
  
  // Community engagement
  votes: {
    up: {
      type: Number,
      default: 0
    },
    down: {
      type: Number,
      default: 0
    },
    users: [{
      user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      },
      vote: {
        type: String,
        enum: ['up', 'down']
      },
      votedAt: {
        type: Date,
        default: Date.now
      }
    }]
  },
  
  // Comments
  comments: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    content: {
      type: String,
      required: true,
      maxlength: [1000, 'Comment cannot exceed 1000 characters']
    },
    isOfficial: {
      type: Boolean,
      default: false
    },
    createdAt: {
      type: Date,
      default: Date.now
    },
    updatedAt: {
      type: Date,
      default: Date.now
    },
    likes: {
      type: Number,
      default: 0
    },
    replies: [{
      user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
      },
      content: {
        type: String,
        required: true,
        maxlength: [500, 'Reply cannot exceed 500 characters']
      },
      createdAt: {
        type: Date,
        default: Date.now
      }
    }]
  }],
  
  // Resolution tracking
  resolution: {
    description: String,
    images: [{
      url: String,
      publicId: String,
      caption: String
    }],
    cost: Number,
    timeSpent: Number, // in hours
    materials: [String],
    resolvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    resolvedAt: Date,
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    verifiedAt: Date
  },
  
  // Timeline
  timeline: [{
    status: String,
    description: String,
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    updatedAt: {
      type: Date,
      default: Date.now
    }
  }],
  
  // Duplicate detection
  duplicateOf: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Issue'
  },
  duplicates: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Issue'
  }],
  
  // IoT Integration
  iotDevice: {
    deviceId: String,
    deviceType: String,
    data: mongoose.Schema.Types.Mixed
  },
  
  // Analytics
  views: {
    type: Number,
    default: 0
  },
  // Clustering and routing information
  clusterId: {
    type: String,
    index: true
  },
  volumeToken: {
    type: String,
    index: true
  },
  areaCode: {
    type: String,
    index: true
  },
  priorityScore: {
    type: Number,
    default: 0,
    index: true
  },
  routingInfo: {
    suggestedDepartment: String,
    routingReason: String,
    isHighVolumeArea: {
      type: Boolean,
      default: false
    },
    nearbyIssuesCount: {
      type: Number,
      default: 0
    }
  },
  shares: {
    type: Number,
    default: 0
  },
  
  // Timestamps
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  },
  resolvedAt: Date,
  closedAt: Date
}, {
  timestamps: true
});

// Indexes
issueSchema.index({ location: '2dsphere' });
issueSchema.index({ status: 1 });
issueSchema.index({ category: 1 });
issueSchema.index({ severity: 1 });
issueSchema.index({ reporter: 1 });
issueSchema.index({ assignedTo: 1 });
issueSchema.index({ department: 1 });
issueSchema.index({ ward: 1, city: 1 });
issueSchema.index({ createdAt: -1 });
issueSchema.index({ 'votes.up': -1 });
issueSchema.index({ priority: -1, createdAt: -1 });
issueSchema.index({ citizenTicketId: 1 });
issueSchema.index({ issueTicketId: 1 });

// Pre-save middleware
issueSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  
  // Update timeline when status changes
  if (this.isModified('status')) {
    this.timeline.push({
      status: this.status,
      description: `Status changed to ${this.status}`,
      updatedAt: new Date()
    });
  }
  
  next();
});

// Instance methods
issueSchema.methods.addVote = function(userId, voteType) {
  const existingVote = this.votes.users.find(v => v.user.toString() === userId.toString());
  
  if (existingVote) {
    if (existingVote.vote === voteType) {
      // Remove vote
      this.votes.users = this.votes.users.filter(v => v.user.toString() !== userId.toString());
      this.votes[voteType]--;
    } else {
      // Change vote
      this.votes[existingVote.vote]--;
      existingVote.vote = voteType;
      this.votes[voteType]++;
    }
  } else {
    // Add new vote
    this.votes.users.push({ user: userId, vote: voteType });
    this.votes[voteType]++;
  }
  
  return this.save();
};

issueSchema.methods.addComment = function(userId, content, isOfficial = false) {
  this.comments.push({
    user: userId,
    content,
    isOfficial,
    createdAt: new Date()
  });
  
  return this.save();
};

issueSchema.methods.updateStatus = function(newStatus, updatedBy, description) {
  this.status = newStatus;
  this.timeline.push({
    status: newStatus,
    description: description || `Status updated to ${newStatus}`,
    updatedBy,
    updatedAt: new Date()
  });
  
  if (newStatus === 'resolved') {
    this.resolvedAt = new Date();
  } else if (newStatus === 'closed') {
    this.closedAt = new Date();
  }
  
  return this.save();
};

// Static methods
issueSchema.statics.findNearby = function(longitude, latitude, radius = 1000) {
  return this.find({
    location: {
      $near: {
        $geometry: {
          type: 'Point',
          coordinates: [longitude, latitude]
        },
        $maxDistance: radius
      }
    }
  });
};

issueSchema.statics.getStats = function() {
  return this.aggregate([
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
        }
      }
    }
  ]);
};

issueSchema.statics.getCategoryStats = function() {
  return this.aggregate([
    {
      $group: {
        _id: '$category',
        count: { $sum: 1 },
        resolved: {
          $sum: { $cond: [{ $eq: ['$status', 'resolved'] }, 1, 0] }
        }
      }
    },
    { $sort: { count: -1 } }
  ]);
};

module.exports = mongoose.model('Issue', issueSchema);
