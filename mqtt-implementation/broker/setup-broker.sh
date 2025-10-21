#!/bin/bash
# Script to set up Mosquitto MQTT broker with mTLS on Ubuntu/Debian

# Exit on error
set -e

echo "Setting up Mosquitto MQTT Broker with mTLS for Smart City Platform..."

# Install Mosquitto
echo "Installing Mosquitto..."
apt-get update
apt-get install -y mosquitto mosquitto-clients

# Create directory structure
echo "Creating directory structure..."
mkdir -p /etc/mosquitto/ca_certificates
mkdir -p /etc/mosquitto/certs
mkdir -p /var/lib/mosquitto
mkdir -p /var/log/mosquitto

# Set permissions
chown -R mosquitto:mosquitto /etc/mosquitto
chown -R mosquitto:mosquitto /var/lib/mosquitto
chown -R mosquitto:mosquitto /var/log/mosquitto

# Copy configuration files
echo "Copying configuration files..."
cp mosquitto.conf /etc/mosquitto/mosquitto.conf
cp acl.conf /etc/mosquitto/acl

# Prompt for certificate paths
echo "Please enter the path to the CA certificate:"
read CA_CERT
echo "Please enter the path to the broker certificate:"
read BROKER_CERT
echo "Please enter the path to the broker private key:"
read BROKER_KEY

# Copy certificates
echo "Copying certificates..."
cp "$CA_CERT" /etc/mosquitto/ca_certificates/ca.crt
cp "$BROKER_CERT" /etc/mosquitto/certs/broker.crt
cp "$BROKER_KEY" /etc/mosquitto/certs/broker.key

# Set proper permissions for certificates
chmod 644 /etc/mosquitto/ca_certificates/ca.crt
chmod 644 /etc/mosquitto/certs/broker.crt
chmod 600 /etc/mosquitto/certs/broker.key
chown mosquitto:mosquitto /etc/mosquitto/ca_certificates/ca.crt
chown mosquitto:mosquitto /etc/mosquitto/certs/broker.crt
chown mosquitto:mosquitto /etc/mosquitto/certs/broker.key

# Restart Mosquitto
echo "Restarting Mosquitto..."
systemctl restart mosquitto

# Check status
echo "Checking Mosquitto status..."
systemctl status mosquitto

echo "MQTT broker setup complete. Broker is running on ports 1883 (localhost) and 8883 (TLS)."
echo "Test the configuration using: mosquitto_sub -h localhost -p 1883 -t 'test' -v"