# MQTT Implementation for Smart City Platform

This directory contains the complete MQTT+mTLS implementation for the IoT subsystem of the Smart City Platform.

## Overview

The IoT subsystem uses MQTT with mutual TLS (mTLS) authentication to provide secure communication between IoT devices and the backend infrastructure. This ensures:

- **Mutual Authentication**: Both client and server authenticate each other using X.509 certificates
- **Data Encryption**: All communication is encrypted using TLS 1.2+
- **Message Integrity**: Messages cannot be tampered with during transmission
- **Non-repudiation**: All actions can be traced back to specific devices

## Directory Structure

```
mqtt-implementation/
├── broker/                    # MQTT broker configuration
│   ├── mosquitto.conf        # Main broker configuration
│   ├── acl.conf             # Access control list
│   └── setup-broker.sh      # Broker setup script
├── clients/
│   ├── esp32/               # ESP32 firmware implementations
│   │   ├── smart_bin.ino    # Smart bin IoT node
│   │   └── air_quality.ino  # Air quality monitor
│   └── simulator/           # Device simulators for testing
│       └── device_simulator.py
├── backend/                 # Backend services
│   ├── mqtt_subscriber.js   # MQTT message processor
│   └── alert_processor.js   # Alert generation service
├── security/                # Certificate management
│   └── generate_certificates.py
└── tools/                   # Development and testing tools
    └── mqtt_cli.py         # Command-line MQTT client
```

## Security Architecture

### Certificate Hierarchy

1. **Root CA** (offline, air-gapped)
   - Self-signed root certificate
   - 20-year validity
   - Used only to sign intermediate CA

2. **Intermediate CA** (operational)
   - Signed by Root CA
   - 10-year validity
   - Used to sign device and service certificates

3. **Device Certificates**
   - Signed by Intermediate CA
   - 1-year validity (renewable)
   - Each device has unique certificate/key pair

4. **Service Certificates**
   - Broker certificate for MQTT server
   - Backend subscriber certificate for data collection

### Topic Structure

All MQTT topics follow a hierarchical structure:

```
smartcity/{city}/{ward}/{device_type}/{device_id}/{message_type}
```

Example topics:
- `smartcity/ranchi/ward-12/smart_bin/BIN-223/telemetry`
- `smartcity/ranchi/ward-12/air_quality/AQ-047/alert`
- `smartcity/ranchi/ward-12/street_light/SL-105/state`

### Message Types

1. **Telemetry** (`/telemetry`)
   - Sensor readings and measurements
   - Published by devices every 10-30 seconds
   - QoS 1 (at least once delivery)

2. **State** (`/state`)
   - Device status and health information
   - Published every 5-10 minutes
   - QoS 1

3. **Alert** (`/alert`)
   - Critical conditions and alarms
   - Published immediately when triggered
   - QoS 1

4. **Command** (`/command`)
   - Device control messages
   - Published by backend to devices
   - QoS 1

5. **Config** (`/config`)
   - Configuration updates
   - Published by backend to devices
   - QoS 1

## Device Types

### Smart Bins
- **Device ID Format**: `BIN-{number}`
- **Sensors**: Ultrasonic fill level, tilt sensor, battery monitor
- **Alerts**: Fill level high (85%+), tilt detected, low battery
- **Power**: Battery powered with solar charging
- **Sleep Mode**: Adaptive based on fill rate

### Air Quality Monitors
- **Device ID Format**: `AQ-{number}`
- **Sensors**: PMS5003 (PM2.5/PM10), BME280 (temp/humidity/pressure)
- **Alerts**: AQI threshold breaches, sensor anomalies
- **Power**: Solar with battery backup
- **Features**: TinyML anomaly detection

### Street Lights
- **Device ID Format**: `SL-{number}`
- **Sensors**: Light sensor, motion detector, current monitor
- **Control**: Brightness adjustment, on/off control
- **Features**: Automatic scheduling, motion-triggered brightness

## Quick Start

### 1. Generate Certificates

```bash
cd security/
python3 generate_certificates.py --output-dir ../certificates
```

### 2. Setup MQTT Broker

```bash
cd broker/
sudo ./setup-broker.sh
```

### 3. Start Backend Services

```bash
cd backend/
npm install
node mqtt_subscriber.js
```

### 4. Test with Simulator

```bash
cd tools/
python3 mqtt_cli.py simulate BIN-001 smart_bin ranchi ward-12 \
  --ca-cert ../certificates/ca-chain.pem \
  --client-cert ../certificates/devices/BIN-001/device-cert.pem \
  --client-key ../certificates/devices/BIN-001/device-key.pem
```

## Configuration

### Environment Variables

```bash
# MQTT Configuration
MQTT_HOST=mqtt.smartcity.gov.in
MQTT_PORT=8883

# Database Configuration
TIMESCALE_HOST=localhost
TIMESCALE_PORT=5432
TIMESCALE_DB=smartcity_timeseries
TIMESCALE_USER=postgres
TIMESCALE_PASSWORD=password

# Redis Configuration
REDIS_HOST=localhost
REDIS_PORT=6379

# MongoDB Configuration
MONGODB_URI=mongodb://localhost:27017/smartcity
```

### Threshold Configuration

Thresholds for alert generation are configured in `alert_processor.js`:

```javascript
const thresholds = {
  air_quality: {
    pm25: { warning: 50, alert: 100, emergency: 200 },
    aqi: { warning: 100, alert: 150, emergency: 300 }
  },
  smart_bin: {
    fillLevel: { warning: 70, alert: 85, emergency: 95 }
  },
  street_light: {
    current: { warning: 0.2, alert: 2.0 }
  }
};
```

## Monitoring and Debugging

### View Live Messages

```bash
python3 tools/mqtt_cli.py monitor \
  --ca-cert certificates/ca-chain.pem \
  --client-cert certificates/backend-subscriber-cert.pem \
  --client-key certificates/backend-subscriber-key.pem
```

### Send Commands

```bash
python3 tools/mqtt_cli.py command BIN-001 ranchi ward-12 smart_bin status \
  --ca-cert certificates/ca-chain.pem \
  --client-cert certificates/backend-subscriber-cert.pem \
  --client-key certificates/backend-subscriber-key.pem
```

### View Broker Logs

```bash
sudo tail -f /var/log/mosquitto/mosquitto.log
```

## Security Best Practices

1. **Certificate Management**
   - Keep Root CA offline and air-gapped
   - Rotate device certificates annually
   - Use HSMs for production CAs

2. **Network Security**
   - Use VPN for device connectivity
   - Implement network segmentation
   - Monitor for anomalous traffic

3. **Device Security**
   - Secure boot and verified boot
   - Encrypted flash storage
   - Regular firmware updates

4. **Operational Security**
   - Log all MQTT connections and messages
   - Monitor certificate expiration
   - Implement certificate revocation

## Integration with Main Platform

The MQTT subsystem integrates with the main Smart City platform through:

1. **Database Integration**
   - TimescaleDB for time-series telemetry data
   - MongoDB for device metadata and alerts
   - PostgreSQL for issue generation

2. **API Integration**
   - REST API for device management
   - WebSocket API for real-time updates
   - GraphQL API for complex queries

3. **Alert Integration**
   - Automatic issue creation for critical alerts
   - Email/SMS notifications
   - Dashboard real-time updates

## Troubleshooting

### Common Issues

1. **Certificate Verification Failed**
   - Check certificate validity dates
   - Verify certificate chain
   - Ensure correct CA certificate

2. **Connection Refused**
   - Check broker is running
   - Verify network connectivity
   - Check firewall rules

3. **Messages Not Received**
   - Verify topic subscriptions
   - Check QoS levels
   - Verify ACL permissions

### Debug Commands

```bash
# Test broker connectivity
mosquitto_pub -h mqtt.smartcity.gov.in -p 8883 -t test -m "hello" \
  --cafile certificates/ca-chain.pem \
  --cert certificates/test-cert.pem \
  --key certificates/test-key.pem

# View broker statistics
mosquitto_sub -h mqtt.smartcity.gov.in -p 8883 -t '$SYS/#' \
  --cafile certificates/ca-chain.pem \
  --cert certificates/backend-subscriber-cert.pem \
  --key certificates/backend-subscriber-key.pem
```

## Performance Considerations

- **Message Rate**: System designed for 10,000+ devices at 1 message/minute
- **Latency**: Sub-second message delivery for alerts
- **Scalability**: Horizontal scaling with multiple broker instances
- **Bandwidth**: Optimized JSON payloads, typically 200-500 bytes

## Future Enhancements

1. **Edge Computing**: Local processing at gateway level
2. **5G Integration**: Direct cellular connectivity for devices
3. **AI/ML**: Predictive maintenance and anomaly detection
4. **Blockchain**: Immutable audit trail for critical alerts
5. **OTA Updates**: Secure firmware update mechanism
