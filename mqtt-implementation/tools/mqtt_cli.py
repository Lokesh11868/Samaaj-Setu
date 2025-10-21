#!/usr/bin/env python3
"""
MQTT Command Line Interface Tool for Smart City Platform

This tool provides a command-line interface for interacting with the MQTT broker
using mutual TLS authentication. It allows sending commands, monitoring topics,
and simulating device behavior for testing.

Features:
- Send commands to devices
- Subscribe to device telemetry and alerts
- Monitor broker statistics
- Simulate device data publication
"""

import argparse
import json
import os
import sys
import time
import ssl
import datetime
import random
from pathlib import Path
from typing import Dict, Any, List

import paho.mqtt.client as mqtt

class MQTTClient:
    def __init__(self, broker_host, broker_port, ca_cert_path, client_cert_path, client_key_path):
        self.broker_host = broker_host
        self.broker_port = broker_port
        self.ca_cert_path = ca_cert_path
        self.client_cert_path = client_cert_path
        self.client_key_path = client_key_path
        
        self.client = None
        self.connected = False
        self.messages_received = []
        
    def setup_client(self, client_id="mqtt-cli-tool"):
        """Setup MQTT client with mTLS"""
        self.client = mqtt.Client(client_id=client_id)
        
        # Set up TLS/SSL
        context = ssl.create_default_context(ssl.Purpose.SERVER_AUTH)
        context.check_hostname = False
        context.verify_mode = ssl.CERT_REQUIRED
        
        # Load certificates
        context.load_verify_locations(self.ca_cert_path)
        context.load_cert_chain(self.client_cert_path, self.client_key_path)
        
        self.client.tls_set_context(context)
        
        # Set callbacks
        self.client.on_connect = self.on_connect
        self.client.on_disconnect = self.on_disconnect
        self.client.on_message = self.on_message
        self.client.on_publish = self.on_publish
        self.client.on_subscribe = self.on_subscribe
        
        return self.client
    
    def on_connect(self, client, userdata, flags, rc):
        """Callback for when the client connects to the broker"""
        if rc == 0:
            print(f"Connected to MQTT broker at {self.broker_host}:{self.broker_port}")
            self.connected = True
        else:
            print(f"Failed to connect to MQTT broker. Return code: {rc}")
            self.connected = False
    
    def on_disconnect(self, client, userdata, rc):
        """Callback for when the client disconnects from the broker"""
        print("Disconnected from MQTT broker")
        self.connected = False
    
    def on_message(self, client, userdata, msg):
        """Callback for when a message is received"""
        timestamp = datetime.datetime.now().isoformat()
        message_data = {
            "timestamp": timestamp,
            "topic": msg.topic,
            "payload": msg.payload.decode('utf-8'),
            "qos": msg.qos,
            "retain": msg.retain
        }
        
        self.messages_received.append(message_data)
        
        # Pretty print the message
        print(f"\n[{timestamp}] Message received:")
        print(f"  Topic: {msg.topic}")
        print(f"  QoS: {msg.qos}")
        print(f"  Retain: {msg.retain}")
        print(f"  Payload: {msg.payload.decode('utf-8')}")
        
        # Try to parse as JSON for better formatting
        try:
            payload_json = json.loads(msg.payload.decode('utf-8'))
            print(f"  Parsed JSON:")
            print(json.dumps(payload_json, indent=4))
        except json.JSONDecodeError:
            pass
        
        print("-" * 50)
    
    def on_publish(self, client, userdata, mid):
        """Callback for when a message is published"""
        print(f"Message published successfully (mid: {mid})")
    
    def on_subscribe(self, client, userdata, mid, granted_qos):
        """Callback for when a subscription is made"""
        print(f"Subscribed successfully (mid: {mid}, granted_qos: {granted_qos})")
    
    def connect(self):
        """Connect to the MQTT broker"""
        try:
            self.client.connect(self.broker_host, self.broker_port, 60)
            self.client.loop_start()
            
            # Wait for connection
            timeout = 10
            while not self.connected and timeout > 0:
                time.sleep(0.1)
                timeout -= 0.1
            
            if not self.connected:
                raise Exception("Connection timeout")
                
        except Exception as e:
            print(f"Failed to connect to MQTT broker: {e}")
            return False
        
        return True
    
    def disconnect(self):
        """Disconnect from the MQTT broker"""
        if self.client:
            self.client.loop_stop()
            self.client.disconnect()
    
    def subscribe(self, topic, qos=1):
        """Subscribe to a topic"""
        if not self.connected:
            print("Not connected to broker")
            return False
        
        result = self.client.subscribe(topic, qos)
        if result[0] == mqtt.MQTT_ERR_SUCCESS:
            print(f"Subscribing to topic: {topic} (QoS: {qos})")
            return True
        else:
            print(f"Failed to subscribe to topic: {topic}")
            return False
    
    def publish(self, topic, payload, qos=1, retain=False):
        """Publish a message to a topic"""
        if not self.connected:
            print("Not connected to broker")
            return False
        
        result = self.client.publish(topic, payload, qos, retain)
        if result[0] == mqtt.MQTT_ERR_SUCCESS:
            print(f"Publishing to topic: {topic}")
            return True
        else:
            print(f"Failed to publish to topic: {topic}")
            return False

class DeviceSimulator:
    def __init__(self, mqtt_client: MQTTClient):
        self.mqtt_client = mqtt_client
        self.device_types = {
            'smart_bin': self.generate_bin_data,
            'air_quality': self.generate_air_quality_data,
            'street_light': self.generate_street_light_data,
            'water_quality': self.generate_water_quality_data
        }
    
    def generate_bin_data(self, device_id):
        """Generate smart bin telemetry data"""
        return {
            "timestamp": datetime.datetime.now().isoformat(),
            "deviceId": device_id,
            "deviceType": "smart_bin",
            "fillLevel": random.randint(0, 100),
            "fillRate": random.uniform(-1, 5),
            "batteryVoltage": random.uniform(3.0, 4.2),
            "batteryPercentage": random.randint(0, 100),
            "tiltDetected": random.choice([True, False]),
            "uptime": random.randint(0, 86400000)
        }
    
    def generate_air_quality_data(self, device_id):
        """Generate air quality telemetry data"""
        pm25 = random.randint(10, 200)
        pm10 = random.randint(15, 300)
        
        # Calculate AQI based on PM2.5
        if pm25 <= 12:
            aqi = int((pm25 / 12) * 50)
        elif pm25 <= 35:
            aqi = int(51 + ((pm25 - 13) / 22) * 49)
        elif pm25 <= 55:
            aqi = int(101 + ((pm25 - 36) / 19) * 49)
        else:
            aqi = int(151 + ((pm25 - 56) / 94) * 49)
        
        return {
            "timestamp": datetime.datetime.now().isoformat(),
            "deviceId": device_id,
            "deviceType": "air_quality",
            "pm25": pm25,
            "pm10": pm10,
            "aqi": aqi,
            "temperature": random.uniform(15, 45),
            "humidity": random.uniform(30, 90),
            "pressure": random.uniform(990, 1020),
            "batteryVoltage": random.uniform(3.0, 4.2),
            "batteryPercentage": random.randint(0, 100),
            "solarVoltage": random.uniform(0, 5),
            "anomaly": random.choice([True, False]),
            "uptime": random.randint(0, 86400000)
        }
    
    def generate_street_light_data(self, device_id):
        """Generate street light telemetry data"""
        return {
            "timestamp": datetime.datetime.now().isoformat(),
            "deviceId": device_id,
            "deviceType": "street_light",
            "status": random.choice(["on", "off", "dimmed"]),
            "brightness": random.randint(0, 100),
            "current": random.uniform(0.1, 1.5),
            "voltage": random.uniform(220, 240),
            "power": random.uniform(20, 100),
            "temperature": random.uniform(25, 60),
            "lightSensor": random.randint(0, 1023),
            "motionDetected": random.choice([True, False]),
            "uptime": random.randint(0, 86400000)
        }
    
    def generate_water_quality_data(self, device_id):
        """Generate water quality telemetry data"""
        return {
            "timestamp": datetime.datetime.now().isoformat(),
            "deviceId": device_id,
            "deviceType": "water_quality",
            "ph": random.uniform(6.5, 8.5),
            "turbidity": random.uniform(0, 10),
            "dissolvedOxygen": random.uniform(5, 15),
            "temperature": random.uniform(15, 35),
            "conductivity": random.uniform(100, 2000),
            "tds": random.randint(50, 500),
            "chlorine": random.uniform(0.1, 2.0),
            "batteryPercentage": random.randint(0, 100),
            "uptime": random.randint(0, 86400000)
        }
    
    def simulate_device(self, device_id, device_type, city, ward, duration=60, interval=10):
        """Simulate a device sending telemetry data"""
        if device_type not in self.device_types:
            print(f"Unknown device type: {device_type}")
            return
        
        print(f"Starting simulation for {device_id} ({device_type}) for {duration} seconds")
        
        telemetry_topic = f"smartcity/{city}/{ward}/{device_type}/{device_id}/telemetry"
        state_topic = f"smartcity/{city}/{ward}/{device_type}/{device_id}/state"
        
        start_time = time.time()
        message_count = 0
        
        while time.time() - start_time < duration:
            # Generate and send telemetry
            telemetry_data = self.device_types[device_type](device_id)
            self.mqtt_client.publish(telemetry_topic, json.dumps(telemetry_data))
            
            message_count += 1
            
            # Send state every 6 messages
            if message_count % 6 == 0:
                state_data = {
                    "timestamp": datetime.datetime.now().isoformat(),
                    "deviceId": device_id,
                    "status": "online",
                    "firmwareVersion": "1.0.0",
                    "wifiSignal": random.randint(-80, -30),
                    "freeHeap": random.randint(10000, 50000),
                    "messageCount": message_count
                }
                self.mqtt_client.publish(state_topic, json.dumps(state_data))
            
            time.sleep(interval)
        
        print(f"Simulation completed. Sent {message_count} messages.")

def main():
    parser = argparse.ArgumentParser(description="MQTT CLI Tool for Smart City Platform")
    parser.add_argument("--broker-host", default="mqtt.smartcity.gov.in", 
                      help="MQTT broker hostname")
    parser.add_argument("--broker-port", type=int, default=8883, 
                      help="MQTT broker port")
    parser.add_argument("--ca-cert", required=True, 
                      help="Path to CA certificate")
    parser.add_argument("--client-cert", required=True, 
                      help="Path to client certificate")
    parser.add_argument("--client-key", required=True, 
                      help="Path to client private key")
    
    subparsers = parser.add_subparsers(dest="command", help="Available commands")
    
    # Subscribe command
    sub_parser = subparsers.add_parser("subscribe", help="Subscribe to topics")
    sub_parser.add_argument("topics", nargs="+", help="Topics to subscribe to")
    sub_parser.add_argument("--qos", type=int, default=1, help="QoS level")
    
    # Publish command
    pub_parser = subparsers.add_parser("publish", help="Publish a message")
    pub_parser.add_argument("topic", help="Topic to publish to")
    pub_parser.add_argument("message", help="Message to publish")
    pub_parser.add_argument("--qos", type=int, default=1, help="QoS level")
    pub_parser.add_argument("--retain", action="store_true", help="Retain message")
    
    # Command command
    cmd_parser = subparsers.add_parser("command", help="Send command to device")
    cmd_parser.add_argument("device_id", help="Device ID")
    cmd_parser.add_argument("city", help="City")
    cmd_parser.add_argument("ward", help="Ward")
    cmd_parser.add_argument("device_type", help="Device type")
    cmd_parser.add_argument("command", help="Command to send")
    cmd_parser.add_argument("--parameters", help="Command parameters (JSON)")
    
    # Simulate command
    sim_parser = subparsers.add_parser("simulate", help="Simulate device")
    sim_parser.add_argument("device_id", help="Device ID")
    sim_parser.add_argument("device_type", 
                           choices=['smart_bin', 'air_quality', 'street_light', 'water_quality'],
                           help="Device type")
    sim_parser.add_argument("city", help="City")
    sim_parser.add_argument("ward", help="Ward")
    sim_parser.add_argument("--duration", type=int, default=60, 
                           help="Simulation duration in seconds")
    sim_parser.add_argument("--interval", type=int, default=10, 
                           help="Message interval in seconds")
    
    # Monitor command
    mon_parser = subparsers.add_parser("monitor", help="Monitor all device topics")
    mon_parser.add_argument("--city", default="+", help="City filter")
    mon_parser.add_argument("--ward", default="+", help="Ward filter")
    mon_parser.add_argument("--device-type", default="+", help="Device type filter")
    mon_parser.add_argument("--message-type", default="+", 
                           help="Message type filter (telemetry, state, alert)")
    
    args = parser.parse_args()
    
    if not args.command:
        parser.print_help()
        return
    
    # Verify certificate files exist
    for cert_path in [args.ca_cert, args.client_cert, args.client_key]:
        if not os.path.exists(cert_path):
            print(f"Certificate file not found: {cert_path}")
            return
    
    # Create MQTT client
    mqtt_client = MQTTClient(
        args.broker_host, args.broker_port, 
        args.ca_cert, args.client_cert, args.client_key
    )
    
    # Setup and connect
    mqtt_client.setup_client()
    if not mqtt_client.connect():
        return
    
    try:
        if args.command == "subscribe":
            for topic in args.topics:
                mqtt_client.subscribe(topic, args.qos)
            
            print("Listening for messages. Press Ctrl+C to exit.")
            while True:
                time.sleep(1)
        
        elif args.command == "publish":
            mqtt_client.publish(args.topic, args.message, args.qos, args.retain)
            time.sleep(1)  # Wait for publish to complete
        
        elif args.command == "command":
            topic = f"smartcity/{args.city}/{args.ward}/{args.device_type}/{args.device_id}/command"
            
            command_data = {
                "timestamp": datetime.datetime.now().isoformat(),
                "command": args.command,
                "messageId": f"cmd-{int(time.time())}"
            }
            
            if args.parameters:
                try:
                    command_data["parameters"] = json.loads(args.parameters)
                except json.JSONDecodeError:
                    print("Invalid JSON in parameters")
                    return
            
            mqtt_client.publish(topic, json.dumps(command_data))
            time.sleep(1)
        
        elif args.command == "simulate":
            simulator = DeviceSimulator(mqtt_client)
            simulator.simulate_device(
                args.device_id, args.device_type, args.city, args.ward,
                args.duration, args.interval
            )
        
        elif args.command == "monitor":
            topics = [
                f"smartcity/{args.city}/{args.ward}/{args.device_type}/+/{args.message_type}"
            ]
            
            for topic in topics:
                mqtt_client.subscribe(topic)
            
            print("Monitoring device topics. Press Ctrl+C to exit.")
            while True:
                time.sleep(1)
    
    except KeyboardInterrupt:
        print("\nExiting...")
    
    finally:
        mqtt_client.disconnect()

if __name__ == "__main__":
    main()