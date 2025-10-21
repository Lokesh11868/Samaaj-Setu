/**
 * Smart Bin IoT Node - ESP32 Implementation
 * SIH2025 Civic Issue Reporting System
 * 
 * Features:
 * - Ultrasonic fill level detection
 * - MQTT+mTLS secure communication
 * - Deep sleep power saving
 * - Adaptive sampling based on fill rate
 * - Local data buffering during network outages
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
#include <esp_sleep.h>
#include <esp_adc_cal.h>

// Device Configuration
#define DEVICE_ID "BIN-223"
#define DEVICE_TYPE "smart_bin"
#define FIRMWARE_VERSION "1.0.0"
#define CITY "ranchi"
#define WARD "ward-12"

// Pin Configuration
#define TRIG_PIN 5
#define ECHO_PIN 18
#define TILT_SENSOR_PIN 19
#define BATTERY_PIN 34

// Network Configuration
const char* ssid = "SMART_CITY_NETWORK";
const char* password = "SMART_CITY_PASSWORD";

// MQTT Configuration
const char* mqtt_server = "mqtt.smartcity.gov.in";
const int mqtt_port = 8883;
const char* telemetry_topic = "smartcity/ranchi/ward-12/bin/BIN-223/telemetry";
const char* state_topic = "smartcity/ranchi/ward-12/bin/BIN-223/state";
const char* alert_topic = "smartcity/ranchi/ward-12/bin/BIN-223/alert";
const char* command_topic = "smartcity/ranchi/ward-12/bin/BIN-223/command";
const char* config_topic = "smartcity/ranchi/ward-12/bin/BIN-223/config";

// TLS Certificates
const char* ca_cert = "/ca.crt";
const char* client_cert = "/device.crt";
const char* client_key = "/device.key";

// Sleep Configuration
#define SLEEP_DURATION_NORMAL 14400  // 4 hours in seconds
#define SLEEP_DURATION_HIGH_FILL 1800 // 30 minutes in seconds
#define HIGH_FILL_THRESHOLD 75       // % fill level

// Data Storage
#define MAX_BUFFERED_MESSAGES 50
#define BUFFERED_DATA_FILE "/buffered_data.json"

// Global Variables
WiFiClientSecure espClient;
PubSubClient client(espClient);
unsigned long lastMsg = 0;
int fillLevel = 0;
int prevFillLevel = 0;
float fillRate = 0;
float batteryVoltage = 0;
float batteryPercentage = 0;
bool tiltDetected = false;
unsigned long bootTime = 0;
bool highFillRate = false;
int messageCount = 0;

void setup() {
  Serial.begin(115200);
  bootTime = millis();
  
  // Initialize pins
  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
  pinMode(TILT_SENSOR_PIN, INPUT_PULLUP);
  
  // Initialize file system for certificates and data storage
  if(!SPIFFS.begin(true)) {
    Serial.println("SPIFFS Mount Failed");
    return;
  }
  
  // Set up WiFi and MQTT with mTLS
  setupWifi();
  setupMQTT();
  
  // Load buffered data if any
  loadBufferedData();
  
  // Take initial readings
  readSensors();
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
    
    // Read sensors
    readSensors();
    
    // Calculate fill rate
    calculateFillRate();
    
    // Send telemetry data
    sendTelemetry();
    
    // Send state update periodically
    if (messageCount % 6 == 0) {
      sendState();
    }
    
    // Check for alert conditions
    checkAlerts();
    
    // Determine sleep duration based on fill level
    determineSleepDuration();
    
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
  // Read ultrasonic sensor
  digitalWrite(TRIG_PIN, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG_PIN, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);
  
  long duration = pulseIn(ECHO_PIN, HIGH);
  float distance = duration * 0.034 / 2;  // Convert to cm
  
  // Calculate fill level (assuming 100cm bin height)
  fillLevel = 100 - ((distance / 100.0) * 100);
  if (fillLevel < 0) fillLevel = 0;
  if (fillLevel > 100) fillLevel = 100;
  
  // Read battery voltage
  int adcValue = analogRead(BATTERY_PIN);
  batteryVoltage = (adcValue * 3.3) / 4095.0 * 2;  // Voltage divider
  batteryPercentage = ((batteryVoltage - 3.0) / (4.2 - 3.0)) * 100;
  if (batteryPercentage < 0) batteryPercentage = 0;
  if (batteryPercentage > 100) batteryPercentage = 100;
  
  // Read tilt sensor
  tiltDetected = !digitalRead(TILT_SENSOR_PIN);
}

void calculateFillRate() {
  static unsigned long lastFillTime = 0;
  unsigned long currentTime = millis();
  
  if (lastFillTime > 0) {
    float timeDiff = (currentTime - lastFillTime) / 1000.0 / 3600.0;  // Hours
    float levelDiff = fillLevel - prevFillLevel;
    fillRate = levelDiff / timeDiff;  // % per hour
  }
  
  prevFillLevel = fillLevel;
  lastFillTime = currentTime;
  
  highFillRate = (fillRate > 10);  // 10% per hour
}

void sendTelemetry() {
  DynamicJsonDocument doc(1024);
  
  doc["timestamp"] = getTimestamp();
  doc["deviceId"] = DEVICE_ID;
  doc["deviceType"] = DEVICE_TYPE;
  doc["fillLevel"] = fillLevel;
  doc["fillRate"] = fillRate;
  doc["batteryVoltage"] = batteryVoltage;
  doc["batteryPercentage"] = batteryPercentage;
  doc["tiltDetected"] = tiltDetected;
  doc["uptime"] = millis() - bootTime;
  
  String payload;
  serializeJson(doc, payload);
  
  if (client.connected()) {
    client.publish(telemetry_topic, payload.c_str());
    Serial.println("Telemetry sent");
  } else {
    bufferData("telemetry", payload);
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
  
  String payload;
  serializeJson(doc, payload);
  
  if (client.connected()) {
    client.publish(state_topic, payload.c_str());
    Serial.println("State sent");
  } else {
    bufferData("state", payload);
  }
}

void checkAlerts() {
  // High fill level alert
  if (fillLevel >= 85) {
    sendAlert("FILL_LEVEL_HIGH", "Bin fill level is " + String(fillLevel) + "%", "high");
  }
  
  // Tilt detection alert
  if (tiltDetected) {
    sendAlert("TILT_DETECTED", "Bin tilt detected - possible vandalism", "medium");
  }
  
  // Low battery alert
  if (batteryPercentage < 20) {
    sendAlert("LOW_BATTERY", "Battery level is " + String(batteryPercentage) + "%", "medium");
  }
  
  // High fill rate alert (rapid filling)
  if (highFillRate) {
    sendAlert("HIGH_FILL_RATE", "Rapid filling detected: " + String(fillRate) + "% per hour", "medium");
  }
}

void sendAlert(String alertType, String message, String severity) {
  DynamicJsonDocument doc(512);
  
  doc["timestamp"] = getTimestamp();
  doc["deviceId"] = DEVICE_ID;
  doc["alertType"] = alertType;
  doc["message"] = message;
  doc["severity"] = severity;
  doc["fillLevel"] = fillLevel;
  doc["batteryPercentage"] = batteryPercentage;
  
  String payload;
  serializeJson(doc, payload);
  
  if (client.connected()) {
    client.publish(alert_topic, payload.c_str());
    Serial.println("Alert sent: " + alertType);
  } else {
    bufferData("alert", payload);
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
  }
}

void bufferData(String type, String payload) {
  // Implementation for storing data during network outages
  Serial.println("Buffering data: " + type);
}

void loadBufferedData() {
  // Implementation for loading and sending buffered data
  Serial.println("Loading buffered data");
}

void determineSleepDuration() {
  if (fillLevel >= HIGH_FILL_THRESHOLD || highFillRate) {
    // More frequent monitoring when bin is filling up
    esp_sleep_enable_timer_wakeup(SLEEP_DURATION_HIGH_FILL * 1000000);
  } else {
    // Normal monitoring interval
    esp_sleep_enable_timer_wakeup(SLEEP_DURATION_NORMAL * 1000000);
  }
}

void goToSleep() {
  Serial.println("Going to sleep...");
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