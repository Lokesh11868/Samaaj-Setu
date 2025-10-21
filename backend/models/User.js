const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    maxlength: [50, 'Name cannot exceed 50 characters']
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email']
  },
  phone: {
    type: String,
    required: [true, 'Phone number is required'],
    unique: true,
    match: [/^[6-9]\d{9}$/, 'Please enter a valid Indian phone number']
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [6, 'Password must be at least 6 characters'],
    select: false
  },
  role: {
    type: String,
    enum: ['citizen', 'municipal_staff', 'department_head', 'super_admin'],
    default: 'citizen'
  },
  avatar: {
    type: String,
    default: null
  },
  isVerified: {
    type: Boolean,
    default: false
  },
  verificationToken: String,
  verificationTokenExpire: Date,
  resetPasswordToken: String,
  resetPasswordExpire: Date,
  
  // Gamification
  points: {
    type: Number,
    default: 0
  },
  level: {
    type: Number,
    default: 1
  },
  badges: [{
    type: String,
    enum: [
      'Civic Hero', 'Top Reporter', 'Community Champion', 'Ward Winner',
      'Green Warrior', 'First Report', 'Streak Master', 'Photo Pro'
    ]
  }],
  
  // Location
  ward: {
    type: String,
    required: function() {
      return this.role === 'citizen';
    }
  },
  city: {
    type: String,
    required: function() {
      return this.role === 'citizen';
    }
  },
  state: {
    type: String,
    required: function() {
      return this.role === 'citizen';
    }
  },
  pincode: {
    type: String,
    required: function() {
      return this.role === 'citizen';
    }
  },
  
  // Preferences
  language: {
    type: String,
    default: 'en',
    enum: ['en', 'hi', 'bn', 'te', 'mr', 'ta', 'gu', 'kn', 'ml', 'pa']
  },
  notifications: {
    email: {
      type: Boolean,
      default: true
    },
    sms: {
      type: Boolean,
      default: true
    },
    push: {
      type: Boolean,
      default: true
    }
  },
  
  // Activity tracking
  lastActive: {
    type: Date,
    default: Date.now
  },
  loginCount: {
    type: Number,
    default: 0
  },
  
  // Social login
  googleId: String,
  facebookId: String,
  
  // Department assignment (for staff)
  department: {
    type: String,
    required: false
  },
  
  // Staff specific
  employeeId: {
    type: String,
    required: false // Make optional for now, can be set later by admin
  },
  
  // Status
  isActive: {
    type: Boolean,
    default: true
  },
  isBlocked: {
    type: Boolean,
    default: false
  },
  blockedReason: String,
  
  // Timestamps
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Indexes
userSchema.index({ ward: 1, city: 1 });
userSchema.index({ role: 1 });
userSchema.index({ points: -1 });
userSchema.index({ createdAt: -1 });

// Pre-save middleware
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Instance methods
userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.addPoints = function(points) {
  this.points += points;
  this.level = Math.floor(this.points / 100) + 1;
  return this.save();
};

userSchema.methods.addBadge = function(badgeName) {
  if (!this.badges.includes(badgeName)) {
    this.badges.push(badgeName);
    return this.save();
  }
  return Promise.resolve(this);
};

userSchema.methods.getPublicProfile = function() {
  return {
    id: this._id,
    name: this.name,
    email: this.email,
    avatar: this.avatar,
    role: this.role,
    points: this.points,
    level: this.level,
    badges: this.badges,
    ward: this.ward,
    city: this.city,
    state: this.state,
    isVerified: this.isVerified,
    createdAt: this.createdAt
  };
};

// Static methods
userSchema.statics.findByEmail = function(email) {
  return this.findOne({ email: email.toLowerCase() });
};

userSchema.statics.findByPhone = function(phone) {
  return this.findOne({ phone });
};

userSchema.statics.getLeaderboard = function(limit = 50, ward = null) {
  const query = ward ? { ward, isActive: true } : { isActive: true };
  return this.find(query)
    .select('name avatar points level badges ward city')
    .sort({ points: -1 })
    .limit(limit);
};

module.exports = mongoose.model('User', userSchema);
