/**
 * MQTT Subscriber Service for Smart City Platform
 * 
 * This service subscribes to all telemetry, state, and alert topics from IoT devices
 * and processes incoming messages to be stored in the database.
 * 
 * Features:
 * - mTLS security with client certificate authentication
 * - Auto-reconnection and offline buffering
 * - Message validation and parsing
 * - Integration with TimescaleDB and MongoDB
 * - Alert generation for threshold breaches
 */

const mqtt = require('mqtt');
const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');
const mongoose = require('mongoose');
const Redis = require('ioredis');
const winston = require('winston');
const { IoTDevice } = require('../../backend/models/IoTDevice');
const { Issue } = require('../../backend/models/Issue');
const { AlertProcessor } = require('./alert_processor');

// Configure logging
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  defaultMeta: { service: 'mqtt-subscriber' },
  transports: [
    new winston.transports.File({ filename: 'error.log', level: 'error' }),
    new winston.transports.File({ filename: 'combined.log' }),
    new winston.transports.Console({ format: winston.format.simple() })
  ]
});

// Database connections
const pgPool = new Pool({
  user: process.env.TIMESCALE_USER || 'postgres',
  host: process.env.TIMESCALE_HOST || 'localhost',
  database: process.env.TIMESCALE_DB || 'smartcity_timeseries',
  password: process.env.TIMESCALE_PASSWORD || 'password',
  port: process.env.TIMESCALE_PORT || 5432,
});

const redis = new Redis({
  host: process.env.REDIS_HOST || 'localhost',
  port: process.env.REDIS_PORT || 6379,
  password: process.env.REDIS_PASSWORD,
  retryDelayOnFailover: 100,
  maxRetriesPerRequest: 3,
});

// Initialize Alert Processor
const alertProcessor = new AlertProcessor(pgPool, mongoose, redis);

// MQTT Configuration
const mqttOptions = {
  host: process.env.MQTT_HOST || 'mqtt.smartcity.gov.in',
  port: process.env.MQTT_PORT || 8883,
  protocol: 'mqtts',
  ca: fs.readFileSync(path.join(__dirname, '../security/ca.crt')),
  cert: fs.readFileSync(path.join(__dirname, '../security/backend-subscriber.crt')),
  key: fs.readFileSync(path.join(__dirname, '../security/backend-subscriber.key')),
  clientId: 'backend-subscriber-' + Math.random().toString(16).substr(2, 8),
  clean: false,
  connectTimeout: 60000,
  reconnectPeriod: 5000,
  keepalive: 60,
  rejectUnauthorized: true
};

class MQTTSubscriber {
  constructor() {
    this.client = null;
    this.isConnected = false;
    this.messageQueue = [];
    this.processingMessages = false;
    
    // Subscribe to all device topics
    this.subscriptionTopics = [
      'smartcity/+/+/+/+/telemetry',
      'smartcity/+/+/+/+/state',
      'smartcity/+/+/+/+/alert'
    ];
    
    this.setupTimescaleDB();
    this.connect();
  }
  
  async setupTimescaleDB() {
    try {
      // Create hypertables for telemetry data if they don't exist
      await pgPool.query(`
        CREATE TABLE IF NOT EXISTS device_telemetry (
          time TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          device_id TEXT NOT NULL,
          device_type TEXT NOT NULL,
          city TEXT NOT NULL,
          ward TEXT NOT NULL,
          data JSONB NOT NULL
        );
      `);
      
      await pgPool.query(`
        SELECT create_hypertable('device_telemetry', 'time', if_not_exists => TRUE);
      `);
      
      await pgPool.query(`
        CREATE INDEX IF NOT EXISTS idx_device_telemetry_device_id 
        ON device_telemetry (device_id, time DESC);
      `);
      
      logger.info('TimescaleDB hypertables created successfully');
    } catch (error) {
      logger.error('Error setting up TimescaleDB:', error);
    }
  }
  
  connect() {
    logger.info('Connecting to MQTT broker...');
    
    this.client = mqtt.connect(mqttOptions);
    
    this.client.on('connect', () => {
      logger.info('Connected to MQTT broker');
      this.isConnected = true;
      
      // Subscribe to all device topics
      this.subscriptionTopics.forEach(topic => {
        this.client.subscribe(topic, { qos: 1 }, (err) => {
          if (err) {
            logger.error(`Failed to subscribe to ${topic}:`, err);
          } else {
            logger.info(`Subscribed to ${topic}`);
          }
        });
      });
      
      // Process any queued messages
      this.processMessageQueue();
    });
    
    this.client.on('message', (topic, message) => {
      this.handleMessage(topic, message.toString());
    });
    
    this.client.on('error', (error) => {
      logger.error('MQTT connection error:', error);
      this.isConnected = false;
    });
    
    this.client.on('close', () => {
      logger.warn('MQTT connection closed');
      this.isConnected = false;
    });
    
    this.client.on('reconnect', () => {
      logger.info('Attempting to reconnect to MQTT broker...');
    });
  }
  
  async handleMessage(topic, message) {
    try {
      // Parse topic to extract device information
      const topicParts = topic.split('/');
      if (topicParts.length !== 6) {
        logger.warn(`Invalid topic format: ${topic}`);
        return;
      }
      
      const [, city, ward, deviceType, deviceId, messageType] = topicParts;
      
      // Parse message JSON
      let messageData;
      try {
        messageData = JSON.parse(message);
      } catch (parseError) {
        logger.error(`Failed to parse message JSON from ${topic}:`, parseError);
        return;
      }
      
      // Add message to queue if not connected or currently processing
      if (!this.isConnected || this.processingMessages) {
        this.messageQueue.push({ topic, messageData, city, ward, deviceType, deviceId, messageType });
        return;
      }
      
      await this.processMessage(messageData, city, ward, deviceType, deviceId, messageType);
      
    } catch (error) {
      logger.error(`Error handling message from ${topic}:`, error);
    }
  }
  
  async processMessage(messageData, city, ward, deviceType, deviceId, messageType) {
    try {
      // Update device last seen
      await this.updateDeviceLastSeen(deviceId, deviceType, city, ward);
      
      switch (messageType) {
        case 'telemetry':
          await this.processTelemetryMessage(messageData, city, ward, deviceType, deviceId);
          break;
          
        case 'state':
          await this.processStateMessage(messageData, city, ward, deviceType, deviceId);
          break;
          
        case 'alert':
          await this.processAlertMessage(messageData, city, ward, deviceType, deviceId);
          break;
          
        default:
          logger.warn(`Unknown message type: ${messageType}`);
      }
      
    } catch (error) {
      logger.error(`Error processing message from ${deviceId}:`, error);
    }
  }
  
  async processTelemetryMessage(messageData, city, ward, deviceType, deviceId) {
    // Store in TimescaleDB
    await pgPool.query(
      'INSERT INTO device_telemetry (time, device_id, device_type, city, ward, data) VALUES ($1, $2, $3, $4, $5, $6)',
      [new Date(messageData.timestamp), deviceId, deviceType, city, ward, messageData]
    );
    
    // Check thresholds and generate alerts if needed
    const sensorReadings = this.extractSensorReadings(messageData, deviceType);
    if (Object.keys(sensorReadings).length > 0) {
      await alertProcessor.checkThresholds(deviceId, deviceType, sensorReadings);
    }
    
    // Store latest values in Redis for quick access
    await redis.setex(`device:${deviceId}:latest`, 3600, JSON.stringify(messageData));
    
    logger.debug(`Processed telemetry from ${deviceId}`);
  }
  
  async processStateMessage(messageData, city, ward, deviceType, deviceId) {
    // Update device state in MongoDB
    try {
      await IoTDevice.findOneAndUpdate(
        { deviceId },
        {
          $set: {
            status: messageData.status,
            lastSeen: new Date(messageData.timestamp),
            firmwareVersion: messageData.firmwareVersion,
            wifiSignal: messageData.wifiSignal,
            freeHeap: messageData.freeHeap,
            messageCount: messageData.messageCount
          }
        },
        { upsert: true }
      );
      
      logger.debug(`Updated state for ${deviceId}`);
    } catch (error) {
      logger.error(`Error updating device state for ${deviceId}:`, error);
    }
  }
  
  async processAlertMessage(messageData, city, ward, deviceType, deviceId) {
    // Process the alert through the alert processor
    await alertProcessor.generateAlert(
      deviceId,
      deviceType,
      messageData.data || {},
      messageData.alertType,
      messageData.message,
      messageData.severity
    );
    
    logger.info(`Processed alert from ${deviceId}: ${messageData.alertType}`);
  }
  
  async updateDeviceLastSeen(deviceId, deviceType, city, ward) {
    try {
      await IoTDevice.findOneAndUpdate(
        { deviceId },
        {
          $set: {
            lastSeen: new Date(),
            status: 'online'
          },
          $setOnInsert: {
            deviceId,
            type: deviceType,
            location: {
              city,
              ward
            },
            createdAt: new Date()
          }
        },
        { upsert: true }
      );
    } catch (error) {
      logger.error(`Error updating last seen for ${deviceId}:`, error);
    }
  }
  
  extractSensorReadings(messageData, deviceType) {
    const readings = {};
    
    switch (deviceType) {
      case 'smart_bin':
        if (messageData.fillLevel !== undefined) readings.fillLevel = messageData.fillLevel;
        break;
        
      case 'air_quality':
      case 'airnode':
        if (messageData.pm25 !== undefined) readings.pm25 = messageData.pm25;
        if (messageData.pm10 !== undefined) readings.pm10 = messageData.pm10;
        if (messageData.aqi !== undefined) readings.aqi = messageData.aqi;
        break;
        
      case 'street_light':
      case 'streetlight':
        if (messageData.current !== undefined) readings.current = messageData.current;
        if (messageData.voltage !== undefined) readings.voltage = messageData.voltage;
        break;
        
      default:
        // Extract numeric values for unknown device types
        Object.keys(messageData).forEach(key => {
          if (typeof messageData[key] === 'number' && key !== 'timestamp') {
            readings[key] = messageData[key];
          }
        });
    }
    
    return readings;
  }
  
  async processMessageQueue() {
    if (this.processingMessages || this.messageQueue.length === 0) {
      return;
    }
    
    this.processingMessages = true;
    logger.info(`Processing ${this.messageQueue.length} queued messages`);
    
    while (this.messageQueue.length > 0) {
      const { messageData, city, ward, deviceType, deviceId, messageType } = this.messageQueue.shift();
      
      try {
        await this.processMessage(messageData, city, ward, deviceType, deviceId, messageType);
      } catch (error) {
        logger.error(`Error processing queued message from ${deviceId}:`, error);
      }
    }
    
    this.processingMessages = false;
    logger.info('Finished processing message queue');
  }
  
  async sendCommand(deviceId, city, ward, deviceType, command) {
    const topic = `smartcity/${city}/${ward}/${deviceType}/${deviceId}/command`;
    const message = JSON.stringify({
      timestamp: new Date().toISOString(),
      command: command.command,
      parameters: command.parameters || {},
      messageId: Math.random().toString(36).substr(2, 9)
    });
    
    return new Promise((resolve, reject) => {
      if (!this.isConnected) {
        reject(new Error('MQTT client not connected'));
        return;
      }
      
      this.client.publish(topic, message, { qos: 1 }, (error) => {
        if (error) {
          logger.error(`Failed to send command to ${deviceId}:`, error);
          reject(error);
        } else {
          logger.info(`Sent command to ${deviceId}: ${command.command}`);
          resolve();
        }
      });
    });
  }
  
  async disconnect() {
    if (this.client) {
      this.client.end();
      logger.info('Disconnected from MQTT broker');
    }
  }
}

// Handle graceful shutdown
process.on('SIGINT', async () => {
  logger.info('Received SIGINT, shutting down gracefully...');
  
  if (mqttSubscriber) {
    await mqttSubscriber.disconnect();
  }
  
  await pgPool.end();
  await mongoose.disconnect();
  redis.disconnect();
  
  process.exit(0);
});

// Initialize and start the subscriber
const mqttSubscriber = new MQTTSubscriber();

module.exports = { MQTTSubscriber };