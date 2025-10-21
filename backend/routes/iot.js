const express = require('express');
const { body, validationResult, query } = require('express-validator');
const IoTDevice = require('../models/IoTDevice');
const Issue = require('../models/Issue');
const { protect, authorize, optionalAuth } = require('../middleware/auth');
const { sendNotification } = require('../utils/notifications');

const router = express.Router();

// @desc    Get all IoT devices
// @route   GET /api/iot/devices
// @access  Public
router.get('/devices', [
  optionalAuth,
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  query('type').optional().isIn([
    'smart_bin', 'street_light', 'air_quality', 'traffic_monitor',
    'water_quality', 'noise_meter', 'weather_station', 'parking_sensor'
  ]).withMessage('Invalid device type'),
  query('status').optional().isIn(['online', 'offline', 'maintenance', 'error']).withMessage('Invalid status'),
  query('ward').optional().isString().withMessage('Ward must be a string'),
  query('city').optional().isString().withMessage('City must be a string')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const {
      page = 1,
      limit = 20,
      type,
      status,
      ward,
      city
    } = req.query;

    // Build filter object
    const filter = {};

    if (type) filter.type = type;
    if (status) filter.status = status;
    if (ward) filter['location.ward'] = ward;
    if (city) filter['location.city'] = city;

    // Ward access control for non-admin users
    if (req.user && req.user.role === 'citizen' && !ward) {
      filter['location.ward'] = req.user.ward;
    }

    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Execute query
    const devices = await IoTDevice.find(filter)
      .sort({ lastUpdate: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await IoTDevice.countDocuments(filter);

    res.json({
      success: true,
      data: {
        devices,
        pagination: {
          current: parseInt(page),
          pages: Math.ceil(total / parseInt(limit)),
          total,
          limit: parseInt(limit)
        }
      }
    });
  } catch (error) {
    console.error('Get IoT devices error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error getting IoT devices'
    });
  }
});

// @desc    Get IoT device by ID
// @route   GET /api/iot/devices/:id
// @access  Public
router.get('/devices/:id', optionalAuth, async (req, res) => {
  try {
    const device = await IoTDevice.findById(req.params.id);

    if (!device) {
      return res.status(404).json({
        success: false,
        message: 'IoT device not found'
      });
    }

    res.json({
      success: true,
      data: {
        device
      }
    });
  } catch (error) {
    console.error('Get IoT device error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error getting IoT device'
    });
  }
});

// @desc    Create new IoT device
// @route   POST /api/iot/devices
// @access  Private (Admin only)
router.post('/devices', [
  protect,
  authorize('super_admin', 'department_head'),
  body('deviceId').notEmpty().withMessage('Device ID is required'),
  body('name').notEmpty().withMessage('Device name is required'),
  body('type').isIn([
    'smart_bin', 'street_light', 'air_quality', 'traffic_monitor',
    'water_quality', 'noise_meter', 'weather_station', 'parking_sensor'
  ]).withMessage('Invalid device type'),
  body('model').notEmpty().withMessage('Device model is required'),
  body('manufacturer').notEmpty().withMessage('Manufacturer is required'),
  body('location.coordinates').isArray({ min: 2, max: 2 }).withMessage('Coordinates must be an array of 2 numbers'),
  body('location.address').notEmpty().withMessage('Address is required'),
  body('location.ward').notEmpty().withMessage('Ward is required'),
  body('location.city').notEmpty().withMessage('City is required'),
  body('location.state').notEmpty().withMessage('State is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const {
      deviceId,
      name,
      type,
      model,
      manufacturer,
      location,
      configuration = {},
      installation = {}
    } = req.body;

    // Check if device ID already exists
    const existingDevice = await IoTDevice.findOne({ deviceId });
    if (existingDevice) {
      return res.status(400).json({
        success: false,
        message: 'Device with this ID already exists'
      });
    }

    // Create device
    const device = await IoTDevice.create({
      deviceId,
      name,
      type,
      model,
      manufacturer,
      location,
      configuration,
      installation: {
        ...installation,
        installedBy: req.user._id,
        installedAt: new Date()
      }
    });

    res.status(201).json({
      success: true,
      message: 'IoT device created successfully',
      data: {
        device
      }
    });
  } catch (error) {
    console.error('Create IoT device error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error creating IoT device'
    });
  }
});

// @desc    Update IoT device data
// @route   PUT /api/iot/devices/:id/data
// @access  Private (Device API)
router.put('/devices/:id/data', [
  body('data').isObject().withMessage('Data must be an object'),
  body('batteryLevel').optional().isInt({ min: 0, max: 100 }).withMessage('Battery level must be between 0 and 100')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { data, batteryLevel } = req.body;

    const device = await IoTDevice.findOne({ deviceId: req.params.id });

    if (!device) {
      return res.status(404).json({
        success: false,
        message: 'IoT device not found'
      });
    }

    // Update device data
    await device.updateData(data);

    // Update battery level if provided
    if (batteryLevel !== undefined) {
      await device.updateBattery(batteryLevel);
    }

    // Check for threshold alerts and generate issues if needed
    await checkThresholdsAndGenerateIssues(device, data);

    res.json({
      success: true,
      message: 'Device data updated successfully',
      data: {
        device: {
          id: device._id,
          deviceId: device.deviceId,
          status: device.status,
          currentData: device.currentData,
          battery: device.battery,
          lastUpdate: device.lastUpdate
        }
      }
    });
  } catch (error) {
    console.error('Update IoT device data error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error updating device data'
    });
  }
});

// @desc    Update IoT device status
// @route   PUT /api/iot/devices/:id/status
// @access  Private (Admin only)
router.put('/devices/:id/status', [
  protect,
  authorize('super_admin', 'department_head', 'municipal_staff'),
  body('status').isIn(['online', 'offline', 'maintenance', 'error']).withMessage('Invalid status')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { status } = req.body;

    const device = await IoTDevice.findById(req.params.id);

    if (!device) {
      return res.status(404).json({
        success: false,
        message: 'IoT device not found'
      });
    }

    device.status = status;
    device.lastUpdate = new Date();
    await device.save();

    res.json({
      success: true,
      message: 'Device status updated successfully',
      data: {
        device: {
          id: device._id,
          deviceId: device.deviceId,
          status: device.status,
          lastUpdate: device.lastUpdate
        }
      }
    });
  } catch (error) {
    console.error('Update IoT device status error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error updating device status'
    });
  }
});

// @desc    Get IoT device alerts
// @route   GET /api/iot/alerts
// @access  Private
router.get('/alerts', [
  protect,
  query('severity').optional().isIn(['low', 'medium', 'high', 'critical']).withMessage('Invalid severity'),
  query('acknowledged').optional().isBoolean().withMessage('Acknowledged must be boolean')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { severity, acknowledged = false } = req.query;

    const alerts = await IoTDevice.getAlerts(severity, acknowledged === 'true');

    res.json({
      success: true,
      data: {
        alerts
      }
    });
  } catch (error) {
    console.error('Get IoT alerts error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error getting IoT alerts'
    });
  }
});

// @desc    Acknowledge IoT alert
// @route   PUT /api/iot/alerts/:alertId/acknowledge
// @access  Private
router.put('/alerts/:alertId/acknowledge', protect, async (req, res) => {
  try {
    const device = await IoTDevice.findOne({ 'alerts._id': req.params.alertId });

    if (!device) {
      return res.status(404).json({
        success: false,
        message: 'Alert not found'
      });
    }

    await device.acknowledgeAlert(req.params.alertId, req.user._id);

    res.json({
      success: true,
      message: 'Alert acknowledged successfully'
    });
  } catch (error) {
    console.error('Acknowledge alert error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error acknowledging alert'
    });
  }
});

// @desc    Schedule device maintenance
// @route   POST /api/iot/devices/:id/maintenance
// @access  Private (Admin only)
router.post('/devices/:id/maintenance', [
  protect,
  authorize('super_admin', 'department_head', 'municipal_staff'),
  body('type').notEmpty().withMessage('Maintenance type is required'),
  body('description').notEmpty().withMessage('Maintenance description is required'),
  body('cost').optional().isNumeric().withMessage('Cost must be a number')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { type, description, cost = 0 } = req.body;

    const device = await IoTDevice.findById(req.params.id);

    if (!device) {
      return res.status(404).json({
        success: false,
        message: 'IoT device not found'
      });
    }

    await device.scheduleMaintenance(type, description, req.user._id, cost);

    res.json({
      success: true,
      message: 'Maintenance scheduled successfully'
    });
  } catch (error) {
    console.error('Schedule maintenance error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error scheduling maintenance'
    });
  }
});

// @desc    Get IoT device statistics
// @route   GET /api/iot/stats
// @access  Public
router.get('/stats', async (req, res) => {
  try {
    const deviceStats = await IoTDevice.getDeviceStats();
    const typeStats = await IoTDevice.getTypeStats();

    res.json({
      success: true,
      data: {
        devices: deviceStats[0] || {
          total: 0,
          online: 0,
          offline: 0,
          maintenance: 0
        },
        types: typeStats
      }
    });
  } catch (error) {
    console.error('Get IoT stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error getting IoT statistics'
    });
  }
});

// @desc    Get nearby IoT devices
// @route   GET /api/iot/nearby
// @access  Public
router.get('/nearby', [
  query('longitude').isFloat().withMessage('Longitude must be a number'),
  query('latitude').isFloat().withMessage('Latitude must be a number'),
  query('radius').optional().isInt({ min: 100, max: 5000 }).withMessage('Radius must be between 100 and 5000 meters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { longitude, latitude, radius = 1000 } = req.query;

    const devices = await IoTDevice.findNearby(parseFloat(longitude), parseFloat(latitude), parseInt(radius));

    res.json({
      success: true,
      data: {
        devices
      }
    });
  } catch (error) {
    console.error('Get nearby IoT devices error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error getting nearby IoT devices'
    });
  }
});

// Helper function to check thresholds and generate issues
async function checkThresholdsAndGenerateIssues(device, data) {
  try {
    const thresholds = device.configuration.thresholds;
    if (!thresholds) return;

    let shouldGenerateIssue = false;
    let issueDescription = '';
    let severity = 'medium';

    // Check smart bin thresholds
    if (device.type === 'smart_bin') {
      if (data.fillLevel > 90) {
        shouldGenerateIssue = true;
        issueDescription = `Smart bin at ${device.location.address} is ${data.fillLevel}% full and needs immediate attention`;
        severity = 'high';
      }
    }

    // Check air quality thresholds
    if (device.type === 'air_quality') {
      if (data.aqi > 150) {
        shouldGenerateIssue = true;
        issueDescription = `Air quality at ${device.location.address} is unhealthy (AQI: ${data.aqi})`;
        severity = 'critical';
      }
    }

    // Check water quality thresholds
    if (device.type === 'water_quality') {
      if (data.pH < 6.5 || data.pH > 8.5) {
        shouldGenerateIssue = true;
        issueDescription = `Water quality at ${device.location.address} is outside safe range (pH: ${data.pH})`;
        severity = 'high';
      }
    }

    // Check noise level thresholds
    if (device.type === 'noise_meter') {
      if (data.decibels > 85) {
        shouldGenerateIssue = true;
        issueDescription = `Noise levels at ${device.location.address} exceed safe limits (${data.decibels} dB)`;
        severity = 'medium';
      }
    }

    // Generate issue if thresholds exceeded
    if (shouldGenerateIssue) {
      const issue = await Issue.create({
        title: `IoT Alert: ${device.name}`,
        description: issueDescription,
        category: getCategoryByDeviceType(device.type),
        subcategory: 'IoT Generated',
        severity: severity,
        location: device.location,
        reporter: null, // System generated
        isAnonymous: true,
        department: getDepartmentByDeviceType(device.type),
        iotDevice: {
          deviceId: device.deviceId,
          deviceType: device.type,
          data: data
        }
      });

      // Send notification
      await sendNotification({
        type: 'iot_alert',
        issueId: issue._id,
        deviceId: device._id,
        severity: severity
      });
    }
  } catch (error) {
    console.error('Error checking thresholds:', error);
  }
}

// Helper functions
function getCategoryByDeviceType(deviceType) {
  const categoryMap = {
    'smart_bin': 'Waste Management',
    'street_light': 'Street Lighting',
    'air_quality': 'Environmental',
    'water_quality': 'Water Supply',
    'noise_meter': 'Environmental',
    'traffic_monitor': 'Transportation',
    'weather_station': 'Environmental',
    'parking_sensor': 'Transportation'
  };

  return categoryMap[deviceType] || 'Other';
}

function getDepartmentByDeviceType(deviceType) {
  const departmentMap = {
    'smart_bin': 'Sanitation',
    'street_light': 'Electricity Board',
    'air_quality': 'Environment Department',
    'water_quality': 'Water Department',
    'noise_meter': 'Environment Department',
    'traffic_monitor': 'Transport Authority',
    'weather_station': 'Environment Department',
    'parking_sensor': 'Transport Authority'
  };

  return departmentMap[deviceType] || 'General Administration';
}

module.exports = router;
