/**
 * Alert Processor Service for Smart City Platform
 * 
 * This service processes alerts from IoT devices, applies threshold rules,
 * and generates notifications and issues when conditions are met.
 */

const { Issue } = require('../../backend/models/Issue');
const { sendNotification } = require('../../backend/utils/notifications');

class AlertProcessor {
  constructor(pgPool, mongoose, redis) {
    this.pgPool = pgPool;
    this.mongoose = mongoose;
    this.redis = redis;
    
    // Load thresholds from configuration
    this.thresholds = {
      air_quality: {
        pm25: {
          warning: 50,
          alert: 100,
          emergency: 200
        },
        aqi: {
          warning: 100,
          alert: 150,
          emergency: 300
        }
      },
      smart_bin: {
        fillLevel: {
          warning: 70,
          alert: 85,
          emergency: 95
        }
      },
      street_light: {
        current: {
          warning: 0.2,  // Low current - potential failure
          alert: 2.0     // High current - potential short circuit
        }
      }
    };
  }
  
  /**
   * Check sensor readings against thresholds
   * @param {string} deviceId - Device ID
   * @param {string} deviceType - Device type
   * @param {object} readings - Sensor readings
   * @returns {Promise<boolean>} True if any threshold breached
   */
  async checkThresholds(deviceId, deviceType, readings) {
    try {
      // Skip if no thresholds defined for this device type
      if (!this.thresholds[deviceType]) {
        return false;
      }
      
      let thresholdBreached = false;
      let severity = 'low';
      let alertType = null;
      let alertMessage = null;
      
      // Check each reading against its threshold
      for (const [parameter, value] of Object.entries(readings)) {
        const paramThresholds = this.thresholds[deviceType][parameter];
        
        if (!paramThresholds) continue;
        
        if (value >= paramThresholds.emergency) {
          thresholdBreached = true;
          severity = 'critical';
          alertType = `${parameter.toUpperCase()}_EMERGENCY`;
          alertMessage = `${parameter} level (${value}) has reached EMERGENCY threshold`;
          break;
        } else if (value >= paramThresholds.alert) {
          thresholdBreached = true;
          severity = 'high';
          alertType = `${parameter.toUpperCase()}_ALERT`;
          alertMessage = `${parameter} level (${value}) has reached ALERT threshold`;
          break;
        } else if (value >= paramThresholds.warning) {
          thresholdBreached = true;
          severity = 'medium';
          alertType = `${parameter.toUpperCase()}_WARNING`;
          alertMessage = `${parameter} level (${value}) has reached WARNING threshold`;
          // Don't break, continue checking for higher severity
        }
      }
      
      // Generate alert if threshold breached
      if (thresholdBreached) {
        // Check if we need to deduplicate (avoid alert spam)
        const shouldSendAlert = await this.checkAlertDeduplication(deviceId, alertType, severity);
        
        if (shouldSendAlert) {
          await this.generateAlert(deviceId, deviceType, readings, alertType, alertMessage, severity);
          return true;
        }
      }
      
      return false;
    } catch (error) {
      console.error('Error checking thresholds:', error);
      return false;
    }
  }
  
  /**
   * Check if we should deduplicate this alert
   */
  async checkAlertDeduplication(deviceId, alertType, severity) {
    // Implement deduplication logic based on redis
    const key = `alert:${deviceId}:${alertType}`;
    
    // Critical alerts always get sent
    if (severity === 'critical') {
      await this.redis.set(key, Date.now(), 'EX', 300); // 5 minute expiry
      return true;
    }
    
    // Check if we've sent this alert recently
    const lastAlertTime = await this.redis.get(key);
    if (lastAlertTime) {
      const elapsedMinutes = (Date.now() - parseInt(lastAlertTime)) / (60 * 1000);
      
      // Different deduplication windows based on severity
      const dedupeWindow = severity === 'high' ? 30 : 60; // 30 min for high, 60 for medium
      
      if (elapsedMinutes < dedupeWindow) {
        return false; // Don't send alert, too soon after last one
      }
    }
    
    // Record this alert and allow it to be sent
    await this.redis.set(key, Date.now(), 'EX', 7200); // 2 hour expiry
    return true;
  }
  
  /**
   * Generate an alert in the system
   */
  async generateAlert(deviceId, deviceType, readings, alertType, alertMessage, severity) {
    try {
      // Get device details (using mongoose require from main backend)
      const IoTDevice = require('../../backend/models/IoTDevice');
      const device = await IoTDevice.findOne({ deviceId });
      
      if (!device) {
        console.warn(`Alert for unknown device: ${deviceId}`);
        return;
      }
      
      // Add alert to device history
      await device.addAlert({
        type: alertType,
        message: alertMessage,
        severity: severity,
        timestamp: new Date(),
        data: readings
      });
      
      // For high/critical severity, create an issue
      if (severity === 'high' || severity === 'critical') {
        await this.createIssueFromAlert(device, alertType, alertMessage, severity, readings);
      }
      
      // Send notifications
      await sendNotification({
        type: 'iot_alert',
        deviceId: device._id,
        alertType: alertType,
        severity: severity,
        message: alertMessage
      });
      
      return true;
    } catch (error) {
      console.error('Error generating alert:', error);
      return false;
    }
  }
  
  /**
   * Create an issue from an alert
   */
  async createIssueFromAlert(device, alertType, alertMessage, severity, readings) {
    try {
      // Map device type to issue category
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
      
      // Create issue
      await Issue.create({
        title: `IoT Alert: ${device.name} - ${alertType}`,
        description: alertMessage,
        category: categoryMap[device.type] || 'Other',
        subcategory: 'IoT Generated',
        severity: this.mapAlertSeverityToIssueSeverity(severity),
        location: {
          coordinates: device.location.coordinates,
          address: device.location.address,
          ward: device.location.ward,
          city: device.location.city,
          state: device.location.state,
          pincode: device.location.pincode
        },
        reporter: null, // System generated
        isAnonymous: true,
        department: this.getDepartmentByDeviceType(device.type),
        iotDevice: {
          deviceId: device.deviceId,
          deviceType: device.type,
          data: readings
        },
        timeline: [{
          status: 'reported',
          description: 'Issue automatically generated from IoT alert',
          updatedAt: new Date()
        }]
      });
      
      console.log(`Created issue from alert: ${device.deviceId} - ${alertType}`);
      return true;
    } catch (error) {
      console.error('Error creating issue from alert:', error);
      return false;
    }
  }
  
  /**
   * Map alert severity to issue severity
   */
  mapAlertSeverityToIssueSeverity(alertSeverity) {
    switch (alertSeverity) {
      case 'critical': return 'critical';
      case 'high': return 'high';
      case 'medium': return 'medium';
      default: return 'low';
    }
  }
  
  /**
   * Get department by device type
   */
  getDepartmentByDeviceType(deviceType) {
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
}

module.exports = { AlertProcessor };