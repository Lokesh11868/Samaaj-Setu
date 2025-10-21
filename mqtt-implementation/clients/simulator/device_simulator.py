#!/usr/bin/env python3
"""
IoT Device Simulator for Smart City Platform

This simulator creates multiple virtual IoT devices that connect to the MQTT broker
and send realistic telemetry data. It's useful for testing the platform without
physical hardware.
"""

import json
import random
import time
import threading
import argparse
import datetime
from pathlib import Path
import ssl
import paho.mqtt.client as mqtt

class IoTDeviceSimulator:
    def __init__(self, device_id, device_type, city, ward, mqtt_config):
        self.device_id = device_id
        self.device_type = device_type
        self.city = city
        self.ward = ward
        self.mqtt_config = mqtt_config
        
        self.client = None
        self.connected = False
        self.running = False
        self.message_count = 0
        
        # Device-specific state
        self.device_state = self.initialize_device_state()
        
        # Topics
        self.telemetry_topic = f"smartcity/{city}/{ward}/{device_type}/{device_id}/telemetry"
        self.state_topic = f"smartcity/{city}/{ward}/{device_type}/{device_id}/state"
        self.alert_topic = f"smartcity/{city}/{ward}/{device_type}/{device_id}/alert"
        self.command_topic = f"smartcity/{city}/{ward}/{device_type}/{device_id}/command"
        self.config_topic = f"smartcity/{city}/{ward}/{device_type}/{device_id}/config"
    
    def initialize_device_state(self):
        """Initialize device-specific state"""
        base_state = {
            "battery_percentage": random.randint(60, 100),
            "firmware_version": "1.0.0",
            "uptime": 0,
            "wifi_signal": random.randint(-80, -30),
            "free_heap": random.randint(10000, 50000)
        }
        
        if self.device_type == "smart_bin":
            base_state.update({
                "fill_level": random.randint(0, 50),
                "fill_rate": random.uniform(0, 2),
                "tilt_detected": False,
                "last_emptied": datetime.datetime.now() - datetime.timedelta(days=random.randint(1, 7))
            })
        
        elif self.device_type == "air_quality":
            base_state.update({
                "pm25_baseline": random.randint(20, 80),
                "pm10_baseline": random.randint(30, 120),
                "temperature_baseline": random.uniform(20, 30),
                "humidity_baseline": random.uniform(40, 70),
                "calibration_date": datetime.datetime.now() - datetime.timedelta(days=random.randint(1, 30))
            })
        
        elif self.device_type == "street_light":
            base_state.update({
                "is_on": False,
                "brightness": 0,
                "motion_detected": False,
                "light_sensor_reading": random.randint(0, 1023),
                "last_maintenance": datetime.datetime.now() - datetime.timedelta(days=random.randint(1, 90))
            })
        
        return base_state
    
    def setup_mqtt_client(self):
        """Setup MQTT client with mTLS"""
        client_id = f"{self.device_type}-{self.device_id}"
        self.client = mqtt.Client(client_id=client_id)
        
        # Set up TLS/SSL
        context = ssl.create_default_context(ssl.Purpose.SERVER_AUTH)
        context.check_hostname = False
        context.verify_mode = ssl.CERT_REQUIRED
        
        # Load certificates
        context.load_verify_locations(self.mqtt_config['ca_cert'])
        context.load_cert_chain(self.mqtt_config['client_cert'], self.mqtt_config['client_key'])
        
        self.client.tls_set_context(context)
        
        # Set callbacks
        self.client.on_connect = self.on_connect
        self.client.on_disconnect = self.on_disconnect
        self.client.on_message = self.on_message
        
    def on_connect(self, client, userdata, flags, rc):
        """Callback for MQTT connection"""
        if rc == 0:
            print(f"[{self.device_id}] Connected to MQTT broker")
            self.connected = True
            
            # Subscribe to command and config topics
            self.client.subscribe(self.command_topic, qos=1)
            self.client.subscribe(self.config_topic, qos=1)
        else:
            print(f"[{self.device_id}] Failed to connect to MQTT broker. RC: {rc}")
            self.connected = False
    
    def on_disconnect(self, client, userdata, rc):
        """Callback for MQTT disconnection"""
        print(f"[{self.device_id}] Disconnected from MQTT broker")
        self.connected = False
    
    def on_message(self, client, userdata, msg):
        """Handle incoming messages"""
        try:
            message = json.loads(msg.payload.decode('utf-8'))
            topic = msg.topic
            
            if topic == self.command_topic:
                self.handle_command(message)
            elif topic == self.config_topic:
                self.handle_config(message)
                
        except json.JSONDecodeError:
            print(f"[{self.device_id}] Failed to parse message: {msg.payload}")
    
    def handle_command(self, command):
        """Handle device commands"""
        cmd = command.get('command')
        
        if cmd == 'status':
            self.send_state()
        elif cmd == 'reset':
            print(f"[{self.device_id}] Simulating device reset")
            self.device_state['uptime'] = 0
            self.message_count = 0
        elif cmd == 'sleep':
            print(f"[{self.device_id}] Simulating sleep mode")
            time.sleep(30)  # Simulate sleep
        elif self.device_type == "street_light" and cmd == 'toggle':
            self.device_state['is_on'] = not self.device_state['is_on']
            print(f"[{self.device_id}] Light toggled to {'ON' if self.device_state['is_on'] else 'OFF'}")
        
        print(f"[{self.device_id}] Executed command: {cmd}")
    
    def handle_config(self, config):
        """Handle configuration updates"""
        print(f"[{self.device_id}] Received config update: {config}")
        # Apply configuration changes to device state
        for key, value in config.items():
            if key in self.device_state:
                self.device_state[key] = value
    
    def generate_telemetry_data(self):
        """Generate device-specific telemetry data"""
        timestamp = datetime.datetime.now().isoformat()
        base_data = {
            "timestamp": timestamp,
            "deviceId": self.device_id,
            "deviceType": self.device_type,
            "batteryPercentage": self.device_state['battery_percentage'],
            "uptime": self.device_state['uptime'],
            "messageCount": self.message_count
        }
        
        # Update device state and add device-specific data
        if self.device_type == "smart_bin":
            # Simulate fill level changes
            if random.random() < 0.1:  # 10% chance of fill level increase
                self.device_state['fill_level'] = min(100, self.device_state['fill_level'] + random.randint(1, 5))
            
            # Simulate battery drain
            if random.random() < 0.05:  # 5% chance of battery decrease
                self.device_state['battery_percentage'] = max(0, self.device_state['battery_percentage'] - 1)
            
            base_data.update({
                "fillLevel": self.device_state['fill_level'],
                "fillRate": self.device_state['fill_rate'],
                "tiltDetected": self.device_state['tilt_detected'],
                "batteryVoltage": 3.0 + (self.device_state['battery_percentage'] / 100) * 1.2
            })
            
            # Check for alert conditions
            if self.device_state['fill_level'] >= 85:
                self.send_alert("FILL_LEVEL_HIGH", f"Fill level is {self.device_state['fill_level']}%", "high")
        
        elif self.device_type == "air_quality":
            # Simulate air quality variations
            pm25 = max(0, self.device_state['pm25_baseline'] + random.randint(-20, 30))
            pm10 = max(0, self.device_state['pm10_baseline'] + random.randint(-30, 50))
            temp = self.device_state['temperature_baseline'] + random.uniform(-5, 10)
            humidity = max(0, min(100, self.device_state['humidity_baseline'] + random.uniform(-20, 20)))
            
            # Calculate AQI
            aqi = self.calculate_aqi(pm25)
            
            base_data.update({
                "pm25": pm25,
                "pm10": pm10,
                "aqi": aqi,
                "temperature": round(temp, 1),
                "humidity": round(humidity, 1),
                "pressure": random.uniform(990, 1020),
                "solarVoltage": random.uniform(0, 5) if 6 <= datetime.datetime.now().hour <= 18 else 0
            })
            
            # Check for alert conditions
            if aqi > 150:
                self.send_alert("AQI_HIGH", f"AQI is {aqi}", "high")
        
        elif self.device_type == "street_light":
            # Simulate light sensor and motion detection
            current_hour = datetime.datetime.now().hour
            is_night = current_hour < 6 or current_hour > 19
            
            if is_night and not self.device_state['is_on']:
                self.device_state['is_on'] = True
                self.device_state['brightness'] = 70
            elif not is_night and self.device_state['is_on']:
                self.device_state['is_on'] = False
                self.device_state['brightness'] = 0
            
            # Simulate motion detection
            if random.random() < 0.05:  # 5% chance of motion
                self.device_state['motion_detected'] = True
                if self.device_state['is_on']:
                    self.device_state['brightness'] = 100
            else:
                self.device_state['motion_detected'] = False
                if self.device_state['is_on']:
                    self.device_state['brightness'] = 70
            
            base_data.update({
                "status": "on" if self.device_state['is_on'] else "off",
                "brightness": self.device_state['brightness'],
                "current": random.uniform(0.5, 1.5) if self.device_state['is_on'] else 0,
                "voltage": random.uniform(220, 240),
                "power": self.device_state['brightness'] * 0.8 if self.device_state['is_on'] else 0,
                "lightSensor": random.randint(0, 1023),
                "motionDetected": self.device_state['motion_detected'],
                "temperature": random.uniform(25, 60)
            })
        
        return base_data
    
    def calculate_aqi(self, pm25):
        """Calculate AQI from PM2.5"""
        if pm25 <= 12:
            return int((pm25 / 12) * 50)
        elif pm25 <= 35:
            return int(51 + ((pm25 - 13) / 22) * 49)
        elif pm25 <= 55:
            return int(101 + ((pm25 - 36) / 19) * 49)
        else:
            return int(151 + ((pm25 - 56) / 94) * 49)
    
    def send_telemetry(self):
        """Send telemetry data"""
        if not self.connected:
            return
        
        data = self.generate_telemetry_data()
        payload = json.dumps(data)
        
        result = self.client.publish(self.telemetry_topic, payload, qos=1)
        if result.rc == mqtt.MQTT_ERR_SUCCESS:
            print(f"[{self.device_id}] Sent telemetry")
        else:
            print(f"[{self.device_id}] Failed to send telemetry")
    
    def send_state(self):
        """Send device state"""
        if not self.connected:
            return
        
        state_data = {
            "timestamp": datetime.datetime.now().isoformat(),
            "deviceId": self.device_id,
            "status": "online",
            "firmwareVersion": self.device_state['firmware_version'],
            "wifiSignal": self.device_state['wifi_signal'],
            "freeHeap": self.device_state['free_heap'],
            "messageCount": self.message_count,
            "batteryPercentage": self.device_state['battery_percentage']
        }
        
        payload = json.dumps(state_data)
        
        result = self.client.publish(self.state_topic, payload, qos=1)
        if result.rc == mqtt.MQTT_ERR_SUCCESS:
            print(f"[{self.device_id}] Sent state")
    
    def send_alert(self, alert_type, message, severity):
        """Send alert"""
        if not self.connected:
            return
        
        alert_data = {
            "timestamp": datetime.datetime.now().isoformat(),
            "deviceId": self.device_id,
            "alertType": alert_type,
            "message": message,
            "severity": severity
        }
        
        payload = json.dumps(alert_data)
        
        result = self.client.publish(self.alert_topic, payload, qos=1)
        if result.rc == mqtt.MQTT_ERR_SUCCESS:
            print(f"[{self.device_id}] Sent alert: {alert_type}")
    
    def start_simulation(self, telemetry_interval=30):
        """Start device simulation"""
        self.setup_mqtt_client()
        
        try:
            self.client.connect(self.mqtt_config['broker_host'], self.mqtt_config['broker_port'], 60)
            self.client.loop_start()
            
            # Wait for connection
            timeout = 10
            while not self.connected and timeout > 0:
                time.sleep(0.1)
                timeout -= 0.1
            
            if not self.connected:
                print(f"[{self.device_id}] Connection timeout")
                return
            
            self.running = True
            state_counter = 0
            
            print(f"[{self.device_id}] Starting simulation...")
            
            while self.running:
                self.message_count += 1
                self.device_state['uptime'] += telemetry_interval
                
                # Send telemetry
                self.send_telemetry()
                
                # Send state every 6 telemetry messages
                state_counter += 1
                if state_counter >= 6:
                    self.send_state()
                    state_counter = 0
                
                time.sleep(telemetry_interval)
        
        except KeyboardInterrupt:
            print(f"[{self.device_id}] Stopping simulation...")
        
        finally:
            self.running = False
            if self.client:
                self.client.loop_stop()
                self.client.disconnect()
    
    def stop_simulation(self):
        """Stop device simulation"""
        self.running = False

class MultiDeviceSimulator:
    def __init__(self, mqtt_config):
        self.mqtt_config = mqtt_config
        self.devices = []
        self.threads = []
    
    def add_device(self, device_id, device_type, city, ward):
        """Add a device to simulation"""
        device = IoTDeviceSimulator(device_id, device_type, city, ward, self.mqtt_config)
        self.devices.append(device)
        return device
    
    def start_all_simulations(self, telemetry_interval=30):
        """Start all device simulations"""
        print(f"Starting simulation for {len(self.devices)} devices...")
        
        for device in self.devices:
            thread = threading.Thread(
                target=device.start_simulation,
                args=(telemetry_interval,),
                daemon=True
            )
            self.threads.append(thread)
            thread.start()
            time.sleep(1)  # Stagger device starts
        
        try:
            # Wait for all threads
            for thread in self.threads:
                thread.join()
        except KeyboardInterrupt:
            print("Stopping all simulations...")
            for device in self.devices:
                device.stop_simulation()

def main():
    parser = argparse.ArgumentParser(description="IoT Device Simulator for Smart City Platform")
    parser.add_argument("--broker-host", default="mqtt.smartcity.gov.in", help="MQTT broker hostname")
    parser.add_argument("--broker-port", type=int, default=8883, help="MQTT broker port")
    parser.add_argument("--ca-cert", required=True, help="Path to CA certificate")
    parser.add_argument("--client-cert", required=True, help="Path to client certificate")
    parser.add_argument("--client-key", required=True, help="Path to client private key")
    parser.add_argument("--interval", type=int, default=30, help="Telemetry interval in seconds")
    parser.add_argument("--city", default="ranchi", help="City name")
    parser.add_argument("--ward", default="ward-12", help="Ward name")
    parser.add_argument("--config", help="Device configuration file (JSON)")
    
    args = parser.parse_args()
    
    mqtt_config = {
        'broker_host': args.broker_host,
        'broker_port': args.broker_port,
        'ca_cert': args.ca_cert,
        'client_cert': args.client_cert,
        'client_key': args.client_key
    }
    
    simulator = MultiDeviceSimulator(mqtt_config)
    
    if args.config:
        # Load devices from config file
        with open(args.config, 'r') as f:
            device_config = json.load(f)
        
        for device in device_config['devices']:
            simulator.add_device(
                device['id'],
                device['type'],
                device.get('city', args.city),
                device.get('ward', args.ward)
            )
    else:
        # Add default devices
        default_devices = [
            ("BIN-001", "smart_bin"),
            ("BIN-002", "smart_bin"),
            ("AQ-001", "air_quality"),
            ("AQ-002", "air_quality"),
            ("SL-001", "street_light"),
            ("SL-002", "street_light")
        ]
        
        for device_id, device_type in default_devices:
            simulator.add_device(device_id, device_type, args.city, args.ward)
    
    simulator.start_all_simulations(args.interval)

if __name__ == "__main__":
    main()