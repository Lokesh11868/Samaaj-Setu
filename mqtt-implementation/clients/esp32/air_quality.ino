/**
 * Air Quality Monitor - ESP32 Implementation
 * SIH2025 Civic Issue Reporting System
 * 
 * Features:
 * - PMS5003 particulate matter sensing
 * - BME280 temperature, humidity, and pressure
 * - MQTT+mTLS secure communication
 * - Solar power management
 * - TinyML anomaly detection at the edge
 */

#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <PubSubClient.h>
#include <ArduinoJson.h>
#include <SPIFFS.h>
#include "time.h"
#include <Wire.h>
#include <Adafruit_Sensor.h>
#include <Adafruit_BME280.h>
#include <SoftwareSerial.h>
#include <esp_sleep.h>
#include <esp_adc_cal.h>

// Device Configuration
#define DEVICE_ID "AQ-047"
#define DEVICE_TYPE "air_quality"
#define FIRMWARE_VERSION "1.0.0"
#define CITY "ranchi"
#define WARD "ward-12"

// Pin Configuration
#define PMS_RX 16
#define PMS_TX 17
#define SOLAR_VOLTAGE_PIN 34
#define BATTERY_VOLTAGE_PIN 35

// Network Configuration
const char* ssid = "SMART_CITY_NETWORK";
const char* password = "SMART_CITY_PASSWORD";

// MQTT Configuration
const char* mqtt_server = "mqtt.smartcity.gov.in";
const int mqtt_port = 8883;
const char* telemetry_topic = "smartcity/ranchi/ward-12/airnode/AQ-047/telemetry";
const char* state_topic = "smartcity/ranchi/ward-12/airnode/AQ-047/state";
const char* alert_topic = "smartcity/ranchi/ward-12/airnode/AQ-047/alert";
const char* command_topic = "smartcity/ranchi/ward-12/airnode/AQ-047/command";
const char* config_topic = "smartcity/ranchi/ward-12/airnode/AQ-047/config";

// TLS Certificates
const char* ca_cert = "/ca.crt";
const char* client_cert = "/device.crt";
const char* client_key = "/device.key";

// Sleep Configuration
#define SLEEP_DURATION_NORMAL 900    // 15 minutes in seconds
#define SLEEP_DURATION_ALERT 300     // 5 minutes in seconds
#define AQI_ALERT_THRESHOLD 150      // AQI threshold for alert

// Sensor includes (placeholder for PMS library)
// #include <PMS.h>
// SoftwareSerial pmsSerial(PMS_RX, PMS_TX);
// PMS pms(pmsSerial);
// PMS::DATA pmsData;

Adafruit_BME280 bme;

// Global Variables
WiFiClientSecure espClient;
PubSubClient client(espClient);
unsigned long lastMsg = 0;
int pm25 = 0;
int pm10 = 0;
float temperature = 0;
float humidity = 0;
float pressure = 0;
float batteryVoltage = 0;
float batteryPercentage = 0;
float solarVoltage = 0;
int aqi = 0;
unsigned long bootTime = 0;
int messageCount = 0;

void setup() {
  // Initialize serial communication
  Serial.begin(115200);
  bootTime = millis();
  
  // Initialize sensors
  // pmsSerial.begin(9600);
  if (!bme.begin(0x76)) {
    Serial.println("Could not find BME280 sensor!");
  }
  
  // Initialize file system for certificates and data storage
  if(!SPIFFS.begin(true)) {
    Serial.println("SPIFFS Mount Failed");
    return;
  }
  
  // Set up WiFi and MQTT with mTLS
  setupWifi();
  setupMQTT();
  
  // Take initial readings
  readSensors();
  calculateAQI();
}

void loop() {
  // Main application logic
  if (!client.connected()) {
    reconnect();
  }
  client.loop();
  
  unsigned long now = millis();
  if (now - lastMsg > 10000) {
    lastMsg = now;
    messageCount++;
    
    // Read sensors and calculate AQI
    readSensors();
    calculateAQI();
    
    // Check for anomalies using TinyML (placeholder)
    bool isAnomaly = detectAnomaly(pm25, pm10, temperature, humidity);
    
    // Send telemetry data
    sendTelemetry(isAnomaly);
    
    // Send state update periodically
    if (messageCount % 6 == 0) {
      sendState();
    }
    
    // Check for alert conditions
    if (aqi > AQI_ALERT_THRESHOLD) {
      sendAlert("AQI_THRESHOLD", "Air quality index exceeded threshold", "high");
    }
    
    // Check if it's time to sleep
    if (messageCount >= 30) {
      goToSleep();
    }
  }
}

void setupWifi() {
  delay(10);
  Serial.println();
  Serial.print("Connecting to ");
  Serial.println(ssid);

  WiFi.begin(ssid, password);

  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }

  Serial.println("");
  Serial.println("WiFi connected");
  Serial.println("IP address: ");
  Serial.println(WiFi.localIP());
}

void setupMQTT() {
  // Load certificates from SPIFFS
  File ca = SPIFFS.open(ca_cert, "r");
  File cert = SPIFFS.open(client_cert, "r");
  File key = SPIFFS.open(client_key, "r");
  
  if (!ca || !cert || !key) {
    Serial.println("Failed to load certificates");
    return;
  }
  
  String ca_string = ca.readString();
  String cert_string = cert.readString();
  String key_string = key.readString();
  
  ca.close();
  cert.close();
  key.close();
  
  // Set certificates
  espClient.setCACert(ca_string.c_str());
  espClient.setCertificate(cert_string.c_str());
  espClient.setPrivateKey(key_string.c_str());
  
  client.setServer(mqtt_server, mqtt_port);
  client.setCallback(callback);
}

void callback(char* topic, byte* payload, unsigned int length) {
  Serial.print("Message arrived [");
  Serial.print(topic);
  Serial.print("] ");
  
  String message = "";
  for (int i = 0; i < length; i++) {
    message += (char)payload[i];
  }
  Serial.println(message);
  
  // Handle commands
  if (strcmp(topic, command_topic) == 0) {
    handleCommand(message);
  }
}

void readSensors() {
  // Read PMS sensor (placeholder - actual implementation would read from PMS5003)
  pm25 = random(10, 150);  // Simulated PM2.5 reading
  pm10 = random(15, 200);  // Simulated PM10 reading
  
  // Read BME280 sensor
  temperature = bme.readTemperature();
  humidity = bme.readHumidity();
  pressure = bme.readPressure() / 100.0F;  // Convert to hPa
  
  // Read battery and solar voltages
  int batteryAdc = analogRead(BATTERY_VOLTAGE_PIN);
  int solarAdc = analogRead(SOLAR_VOLTAGE_PIN);
  
  batteryVoltage = (batteryAdc * 3.3) / 4095.0 * 2;  // Voltage divider
  solarVoltage = (solarAdc * 3.3) / 4095.0 * 2;      // Voltage divider
  
  batteryPercentage = ((batteryVoltage - 3.0) / (4.2 - 3.0)) * 100;
  if (batteryPercentage < 0) batteryPercentage = 0;
  if (batteryPercentage > 100) batteryPercentage = 100;
}

void calculateAQI() {
  // Simplified AQI calculation based on PM2.5
  if (pm25 <= 12) {
    aqi = map(pm25, 0, 12, 0, 50);
  } else if (pm25 <= 35) {
    aqi = map(pm25, 13, 35, 51, 100);
  } else if (pm25 <= 55) {
    aqi = map(pm25, 36, 55, 101, 150);
  } else if (pm25 <= 150) {
    aqi = map(pm25, 56, 150, 151, 200);
  } else if (pm25 <= 250) {
    aqi = map(pm25, 151, 250, 201, 300);
  } else {
    aqi = map(pm25, 251, 500, 301, 500);
  }
}

bool detectAnomaly(float pm25, float pm10, float temp, float hum) {
  // Placeholder for TinyML anomaly detection
  // In actual implementation, this would use a trained TensorFlow Lite model
  
  // Simple rule-based anomaly detection for now
  if (pm25 > 200 || pm10 > 300) return true;
  if (temp < -10 || temp > 60) return true;
  if (hum < 5 || hum > 95) return true;
  
  return false;
}

void sendTelemetry(bool isAnomaly) {
  DynamicJsonDocument doc(1024);
  
  doc["timestamp"] = getTimestamp();
  doc["deviceId"] = DEVICE_ID;
  doc["deviceType"] = DEVICE_TYPE;
  doc["pm25"] = pm25;
  doc["pm10"] = pm10;
  doc["aqi"] = aqi;
  doc["temperature"] = temperature;
  doc["humidity"] = humidity;
  doc["pressure"] = pressure;
  doc["batteryVoltage"] = batteryVoltage;
  doc["batteryPercentage"] = batteryPercentage;
  doc["solarVoltage"] = solarVoltage;
  doc["anomaly"] = isAnomaly;
  doc["uptime"] = millis() - bootTime;
  
  String payload;
  serializeJson(doc, payload);
  
  if (client.connected()) {
    client.publish(telemetry_topic, payload.c_str());
    Serial.println("Telemetry sent");
  }
}

void sendState() {
  DynamicJsonDocument doc(512);
  
  doc["timestamp"] = getTimestamp();
  doc["deviceId"] = DEVICE_ID;
  doc["status"] = "online";
  doc["firmwareVersion"] = FIRMWARE_VERSION;
  doc["wifiSignal"] = WiFi.RSSI();
  doc["freeHeap"] = ESP.getFreeHeap();
  doc["messageCount"] = messageCount;
  doc["isCharging"] = (solarVoltage > batteryVoltage);
  
  String payload;
  serializeJson(doc, payload);
  
  if (client.connected()) {
    client.publish(state_topic, payload.c_str());
    Serial.println("State sent");
  }
}

void sendAlert(String alertType, String message, String severity) {
  DynamicJsonDocument doc(512);
  
  doc["timestamp"] = getTimestamp();
  doc["deviceId"] = DEVICE_ID;
  doc["alertType"] = alertType;
  doc["message"] = message;
  doc["severity"] = severity;
  doc["pm25"] = pm25;
  doc["pm10"] = pm10;
  doc["aqi"] = aqi;
  
  String payload;
  serializeJson(doc, payload);
  
  if (client.connected()) {
    client.publish(alert_topic, payload.c_str());
    Serial.println("Alert sent: " + alertType);
  }
}

void handleCommand(String message) {
  DynamicJsonDocument doc(512);
  deserializeJson(doc, message);
  
  String command = doc["command"];
  
  if (command == "sleep") {
    goToSleep();
  } else if (command == "reset") {
    ESP.restart();
  } else if (command == "status") {
    sendState();
  } else if (command == "calibrate") {
    // Perform sensor calibration
    Serial.println("Calibrating sensors...");
  }
}

void goToSleep() {
  Serial.println("Going to sleep...");
  
  // Determine sleep duration based on air quality
  if (aqi > AQI_ALERT_THRESHOLD) {
    esp_sleep_enable_timer_wakeup(SLEEP_DURATION_ALERT * 1000000);
  } else {
    esp_sleep_enable_timer_wakeup(SLEEP_DURATION_NORMAL * 1000000);
  }
  
  WiFi.disconnect();
  esp_deep_sleep_start();
}

void reconnect() {
  while (!client.connected()) {
    Serial.print("Attempting MQTT connection...");
    if (client.connect(DEVICE_ID)) {
      Serial.println("connected");
      client.subscribe(command_topic);
      client.subscribe(config_topic);
    } else {
      Serial.print("failed, rc=");
      Serial.print(client.state());
      Serial.println(" try again in 5 seconds");
      delay(5000);
    }
  }
}

String getTimestamp() {
  time_t now;
  time(&now);
  char timestamp[30];
  strftime(timestamp, sizeof(timestamp), "%Y-%m-%dT%H:%M:%SZ", gmtime(&now));
  return String(timestamp);
}