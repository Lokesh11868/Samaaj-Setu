const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema({
  author: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  content: {
    type: String,
    required: true,
    maxLength: 1000
  },
  likes: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  replies: [{
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    content: {
      type: String,
      required: true,
      maxLength: 500
    },
    createdAt: {
      type: Date,
      default: Date.now
    },
    likes: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }]
  }],
  createdAt: {
    type: Date,
    default: Date.now
  }
});

const communityPostSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    maxLength: 200
  },
  content: {
    type: String,
    required: true,
    maxLength: 5000
  },
  author: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  type: {
    type: String,
    enum: ['blog', 'discussion', 'question', 'announcement', 'success_story'],
    default: 'discussion'
  },
  category: {
    type: String,
    enum: [
      'waste_management',
      'river_cleaning',
      'tree_plantation',
      'traffic_management',
      'infrastructure',
      'community_service',
      'environmental',
      'volunteering',
      'open_source',
      'general'
    ],
    required: true
  },
  tags: [{
    type: String,
    maxLength: 50
  }],
  images: [{
    url: String,
    caption: String
  }],
  location: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point'
    },
    coordinates: {
      type: [Number], // [longitude, latitude]
      index: '2dsphere'
    },
    address: String,
    city: String
  },
  likes: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    reaction: {
      type: String,
      enum: ['like', 'love', 'support', 'celebrate'],
      default: 'like'
    }
  }],
  comments: [commentSchema],
  shares: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    sharedAt: {
      type: Date,
      default: Date.now
    }
  }],
  views: {
    type: Number,
    default: 0
  },
  isPinned: {
    type: Boolean,
    default: false
  },
  isApproved: {
    type: Boolean,
    default: true
  },
  moderationFlags: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    reason: String,
    flaggedAt: {
      type: Date,
      default: Date.now
    }
  }],
  metadata: {
    readTime: Number, // estimated read time in minutes
    difficulty: {
      type: String,
      enum: ['beginner', 'intermediate', 'advanced']
    },
    impact: {
      type: String,
      enum: ['individual', 'local', 'citywide', 'regional']
    }
  }
}, {
  timestamps: true
});

// Indexes for better performance
communityPostSchema.index({ category: 1, createdAt: -1 });
communityPostSchema.index({ author: 1, createdAt: -1 });
communityPostSchema.index({ tags: 1 });
communityPostSchema.index({ 'location.coordinates': '2dsphere' });
communityPostSchema.index({ isPinned: -1, createdAt: -1 });

// Virtual for like count
communityPostSchema.virtual('likeCount').get(function() {
  return this.likes.length;
});

// Virtual for comment count
communityPostSchema.virtual('commentCount').get(function() {
  return this.comments.length;
});

// Virtual for share count
communityPostSchema.virtual('shareCount').get(function() {
  return this.shares.length;
});

// Method to check if user has liked the post
communityPostSchema.methods.isLikedBy = function(userId) {
  return this.likes.some(like => like.user.toString() === userId.toString());
};

// Method to get user's reaction
communityPostSchema.methods.getUserReaction = function(userId) {
  const like = this.likes.find(like => like.user.toString() === userId.toString());
  return like ? like.reaction : null;
};

module.exports = mongoose.model('CommunityPost', communityPostSchema);
