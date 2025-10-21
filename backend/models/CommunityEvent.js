const mongoose = require('mongoose');

const communityEventSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    maxLength: 200
  },
  description: {
    type: String,
    required: true,
    maxLength: 2000
  },
  organizer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  coOrganizers: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  category: {
    type: String,
    enum: [
      'cleanup_drive',
      'tree_plantation',
      'awareness_campaign',
      'skill_workshop',
      'community_meeting',
      'fundraising',
      'river_cleaning',
      'waste_segregation',
      'traffic_management',
      'other'
    ],
    required: true
  },
  type: {
    type: String,
    enum: ['volunteer', 'educational', 'fundraising', 'social', 'environmental'],
    required: true
  },
  startDate: {
    type: Date,
    required: true
  },
  endDate: {
    type: Date,
    required: true
  },
  location: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point'
    },
    coordinates: {
      type: [Number], // [longitude, latitude]
      index: '2dsphere',
      required: true
    },
    address: {
      type: String,
      required: true
    },
    landmark: String,
    city: {
      type: String,
      required: true
    }
  },
  maxParticipants: {
    type: Number,
    required: true,
    min: 1
  },
  participants: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    joinedAt: {
      type: Date,
      default: Date.now
    },
    role: {
      type: String,
      enum: ['participant', 'volunteer', 'coordinator'],
      default: 'participant'
    },
    status: {
      type: String,
      enum: ['registered', 'confirmed', 'attended', 'cancelled'],
      default: 'registered'
    }
  }],
  waitingList: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    joinedAt: {
      type: Date,
      default: Date.now
    }
  }],
  requirements: {
    skills: [String],
    equipment: [String],
    experience: {
      type: String,
      enum: ['none', 'beginner', 'intermediate', 'advanced']
    },
    ageLimit: {
      min: Number,
      max: Number
    }
  },
  rewards: {
    points: {
      type: Number,
      default: 0
    },
    certificates: Boolean,
    badges: [String],
    other: [String]
  },
  images: [{
    url: String,
    caption: String,
    isPrimary: Boolean
  }],
  status: {
    type: String,
    enum: ['draft', 'published', 'ongoing', 'completed', 'cancelled'],
    default: 'draft'
  },
  visibility: {
    type: String,
    enum: ['public', 'private', 'invite_only'],
    default: 'public'
  },
  registrationDeadline: Date,
  contactInfo: {
    phone: String,
    email: String,
    whatsapp: String
  },
  socialLinks: {
    facebook: String,
    instagram: String,
    twitter: String,
    website: String
  },
  updates: [{
    title: String,
    content: String,
    postedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    postedAt: {
      type: Date,
      default: Date.now
    }
  }],
  feedback: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    rating: {
      type: Number,
      min: 1,
      max: 5
    },
    comment: String,
    submittedAt: {
      type: Date,
      default: Date.now
    }
  }],
  tags: [String],
  isRecurring: {
    type: Boolean,
    default: false
  },
  recurringPattern: {
    frequency: {
      type: String,
      enum: ['weekly', 'monthly', 'yearly']
    },
    interval: Number, // every X weeks/months/years
    endDate: Date
  }
}, {
  timestamps: true
});

// Indexes
communityEventSchema.index({ startDate: 1, status: 1 });
communityEventSchema.index({ category: 1, startDate: 1 });
communityEventSchema.index({ organizer: 1, startDate: -1 });
communityEventSchema.index({ 'location.coordinates': '2dsphere' });
communityEventSchema.index({ tags: 1 });

// Virtuals
communityEventSchema.virtual('participantCount').get(function() {
  return this.participants.filter(p => p.status !== 'cancelled').length;
});

communityEventSchema.virtual('availableSpots').get(function() {
  return this.maxParticipants - this.participantCount;
});

communityEventSchema.virtual('isFull').get(function() {
  return this.participantCount >= this.maxParticipants;
});

communityEventSchema.virtual('averageRating').get(function() {
  if (this.feedback.length === 0) return 0;
  const sum = this.feedback.reduce((acc, f) => acc + f.rating, 0);
  return sum / this.feedback.length;
});

// Methods
communityEventSchema.methods.isParticipant = function(userId) {
  return this.participants.some(p => 
    p.user.toString() === userId.toString() && p.status !== 'cancelled'
  );
};

communityEventSchema.methods.isOrganizer = function(userId) {
  return this.organizer.toString() === userId.toString() || 
         this.coOrganizers.some(co => co.toString() === userId.toString());
};

communityEventSchema.methods.canJoin = function() {
  const now = new Date();
  return this.status === 'published' && 
         this.endDate > now && // Allow joining if event hasn't ended (instead of just checking start date)
         (!this.registrationDeadline || this.registrationDeadline > now) &&
         !this.isFull;
};

module.exports = mongoose.model('CommunityEvent', communityEventSchema);
