const mongoose = require('mongoose');

const iotDeviceSchema = new mongoose.Schema({
  deviceId: {
    type: String,
    required: [true, 'Device ID is required'],
    unique: true
  },
  name: {
    type: String,
    required: [true, 'Device name is required'],
    trim: true
  },
  type: {
    type: String,
    required: [true, 'Device type is required'],
    enum: [
      'smart_bin', 'street_light', 'air_quality', 'traffic_monitor',
      'water_quality', 'noise_meter', 'weather_station', 'parking_sensor'
    ]
  },
  model: {
    type: String,
    required: [true, 'Device model is required']
  },
  manufacturer: {
    type: String,
    required: [true, 'Manufacturer is required']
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
      type: String,
      required: [true, 'Address is required']
    },
    ward: {
      type: String,
      required: [true, 'Ward is required']
    },
    city: {
      type: String,
      required: [true, 'City is required']
    },
    state: {
      type: String,
      required: [true, 'State is required']
    }
  },
  
  // Status
  status: {
    type: String,
    enum: ['online', 'offline', 'maintenance', 'error'],
    default: 'offline'
  },
  battery: {
    level: {
      type: Number,
      min: 0,
      max: 100,
      default: 0
    },
    lastUpdated: {
      type: Date,
      default: Date.now
    }
  },
  
  // Configuration
  configuration: {
    samplingRate: {
      type: Number,
      default: 300 // seconds
    },
    thresholds: mongoose.Schema.Types.Mixed,
    alerts: [{
      type: String,
      condition: String,
      value: Number,
      enabled: {
        type: Boolean,
        default: true
      }
    }]
  },
  
  // Current data
  currentData: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  
  // Historical data (last 24 hours)
  historicalData: [{
    timestamp: {
      type: Date,
      default: Date.now
    },
    data: mongoose.Schema.Types.Mixed
  }],
  
  // Maintenance
  maintenance: {
    lastMaintenance: Date,
    nextMaintenance: Date,
    maintenanceInterval: {
      type: Number,
      default: 30 // days
    },
    maintenanceHistory: [{
      date: Date,
      type: String,
      description: String,
      performedBy: String,
      cost: Number
    }]
  },
  
  // Alerts
  alerts: [{
    type: {
      type: String,
      enum: ['battery_low', 'device_offline', 'threshold_exceeded', 'maintenance_due', 'error']
    },
    message: String,
    severity: {
      type: String,
      enum: ['low', 'medium', 'high', 'critical'],
      default: 'medium'
    },
    timestamp: {
      type: Date,
      default: Date.now
    },
    acknowledged: {
      type: Boolean,
      default: false
    },
    acknowledgedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    acknowledgedAt: Date
  }],
  
  // Installation
  installation: {
    installedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    installedAt: {
      type: Date,
      default: Date.now
    },
    warrantyExpiry: Date,
    cost: Number
  },
  
  // Network
  network: {
    signalStrength: {
      type: Number,
      min: -120,
      max: 0
    },
    connectionType: {
      type: String,
      enum: ['wifi', 'cellular', 'ethernet', 'lora'],
      default: 'cellular'
    },
    ipAddress: String,
    macAddress: String
  },
  
  // Energy consumption
  energy: {
    consumption: {
      type: Number,
      default: 0 // watts
    },
    efficiency: {
      type: Number,
      min: 0,
      max: 100
    }
  },
  
  // Timestamps
  lastUpdate: {
    type: Date,
    default: Date.now
  },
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
iotDeviceSchema.index({ location: '2dsphere' });
iotDeviceSchema.index({ type: 1 });
iotDeviceSchema.index({ status: 1 });
iotDeviceSchema.index({ 'location.ward': 1, 'location.city': 1 });
iotDeviceSchema.index({ lastUpdate: -1 });
iotDeviceSchema.index({ 'alerts.acknowledged': 1, 'alerts.severity': 1 });

// Pre-save middleware
iotDeviceSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  
  // Limit historical data to last 24 hours
  const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
  this.historicalData = this.historicalData.filter(data => data.timestamp > oneDayAgo);
  
  next();
});

// Instance methods
iotDeviceSchema.methods.updateData = function(newData) {
  this.currentData = newData;
  this.lastUpdate = new Date();
  
  // Add to historical data
  this.historicalData.push({
    timestamp: new Date(),
    data: newData
  });
  
  // Check thresholds and generate alerts
  this.checkThresholds(newData);
  
  return this.save();
};

iotDeviceSchema.methods.checkThresholds = function(data) {
  if (!this.configuration.thresholds) return;
  
  const thresholds = this.configuration.thresholds;
  
  Object.keys(thresholds).forEach(key => {
    if (data[key] !== undefined) {
      const threshold = thresholds[key];
      const value = data[key];
      
      if (threshold.min !== undefined && value < threshold.min) {
        this.addAlert('threshold_exceeded', `${key} is below minimum threshold`, 'medium');
      }
      
      if (threshold.max !== undefined && value > threshold.max) {
        this.addAlert('threshold_exceeded', `${key} exceeds maximum threshold`, 'high');
      }
    }
  });
};

iotDeviceSchema.methods.addAlert = function(type, message, severity = 'medium') {
  // Check if similar alert already exists
  const existingAlert = this.alerts.find(alert => 
    alert.type === type && 
    !alert.acknowledged && 
    (Date.now() - alert.timestamp.getTime()) < 300000 // 5 minutes
  );
  
  if (!existingAlert) {
    this.alerts.push({
      type,
      message,
      severity,
      timestamp: new Date()
    });
  }
};

iotDeviceSchema.methods.acknowledgeAlert = function(alertId, userId) {
  const alert = this.alerts.id(alertId);
  if (alert) {
    alert.acknowledged = true;
    alert.acknowledgedBy = userId;
    alert.acknowledgedAt = new Date();
    return this.save();
  }
  return Promise.reject(new Error('Alert not found'));
};

iotDeviceSchema.methods.updateBattery = function(level) {
  this.battery.level = level;
  this.battery.lastUpdated = new Date();
  
  if (level < 20) {
    this.addAlert('battery_low', `Battery level is critically low: ${level}%`, 'critical');
  } else if (level < 50) {
    this.addAlert('battery_low', `Battery level is low: ${level}%`, 'medium');
  }
  
  return this.save();
};

iotDeviceSchema.methods.scheduleMaintenance = function(type, description, performedBy, cost) {
  this.maintenance.maintenanceHistory.push({
    date: new Date(),
    type,
    description,
    performedBy,
    cost
  });
  
  this.maintenance.lastMaintenance = new Date();
  this.maintenance.nextMaintenance = new Date(Date.now() + this.maintenance.maintenanceInterval * 24 * 60 * 60 * 1000);
  
  return this.save();
};

// Static methods
iotDeviceSchema.statics.findNearby = function(longitude, latitude, radius = 1000) {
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

iotDeviceSchema.statics.getDeviceStats = function() {
  return this.aggregate([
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
};

iotDeviceSchema.statics.getTypeStats = function() {
  return this.aggregate([
    {
      $group: {
        _id: '$type',
        count: { $sum: 1 },
        online: {
          $sum: { $cond: [{ $eq: ['$status', 'online'] }, 1, 0] }
        }
      }
    },
    { $sort: { count: -1 } }
  ]);
};

iotDeviceSchema.statics.getAlerts = function(severity = null, acknowledged = false) {
  const matchStage = { 'alerts.acknowledged': acknowledged };
  if (severity) {
    matchStage['alerts.severity'] = severity;
  }
  
  return this.aggregate([
    { $unwind: '$alerts' },
    { $match: matchStage },
    {
      $lookup: {
        from: 'users',
        localField: 'alerts.acknowledgedBy',
        foreignField: '_id',
        as: 'acknowledgedByUser'
      }
    },
    {
      $project: {
        deviceId: 1,
        name: 1,
        type: 1,
        location: 1,
        alert: '$alerts',
        acknowledgedByUser: { $arrayElemAt: ['$acknowledgedByUser', 0] }
      }
    },
    { $sort: { 'alert.timestamp': -1 } }
  ]);
};

module.exports = mongoose.model('IoTDevice', iotDeviceSchema);
