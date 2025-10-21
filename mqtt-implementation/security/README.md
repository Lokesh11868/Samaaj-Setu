# Security Implementation for MQTT+mTLS

This directory contains the security implementation for the Smart City IoT platform's MQTT infrastructure using mutual TLS (mTLS) authentication.

## Overview

The security model uses a hierarchical Public Key Infrastructure (PKI) with X.509 certificates to provide:

- **Mutual Authentication**: Both devices and services authenticate each other
- **Transport Encryption**: All MQTT traffic is encrypted using TLS 1.2+
- **Access Control**: Fine-grained permissions based on certificate identities
- **Non-repudiation**: All actions are cryptographically tied to specific certificates

## Certificate Hierarchy

### Root Certificate Authority (CA)
- **Purpose**: Top-level trust anchor for the entire PKI
- **Storage**: Offline, air-gapped secure environment
- **Validity**: 20 years
- **Usage**: Only used to sign the Intermediate CA certificate

### Intermediate Certificate Authority
- **Purpose**: Operational CA for signing device and service certificates
- **Storage**: Secure server with HSM protection (recommended)
- **Validity**: 10 years
- **Usage**: Signs all device, broker, and backend service certificates

### Device Certificates
- **Purpose**: Authenticate individual IoT devices
- **Validity**: 1 year (renewable)
- **Common Name**: Device ID (e.g., BIN-001, AQ-047)
- **Key Usage**: Client authentication
- **Subject Alternative Names**: Device URN and DNS names

### Service Certificates
- **Purpose**: Authenticate backend services and MQTT broker
- **Validity**: 2 years
- **Types**:
  - Broker certificate for MQTT server
  - Backend subscriber certificate for data collection

## Certificate Generation

### Quick Start

Generate all certificates for the system:

```bash
python3 generate_certificates.py --output-dir ./certificates
```

### Custom Device Certificate

Generate certificate for a specific device:

```bash
python3 generate_certificates.py \
  --device-id NEW-DEVICE-001 \
  --device-type smart_bin \
  --output-dir ./certificates
```

### Certificate Files Structure

After generation, certificates are organized as:

```
certificates/
├── ca/
│   ├── ca-key.pem           # Root CA private key (KEEP SECURE!)
│   └── ca-cert.pem          # Root CA certificate
├── intermediate/
│   ├── intermediate-key.pem  # Intermediate CA private key
│   ├── intermediate-cert.pem # Intermediate CA certificate
│   └── ca-chain.pem         # Certificate chain (intermediate + root)
├── broker/
│   ├── broker-key.pem       # MQTT broker private key
│   └── broker-cert.pem      # MQTT broker certificate
├── devices/
│   └── {device-id}/
│       ├── device-key.pem   # Device private key
│       └── device-cert.pem  # Device certificate
├── backend-subscriber-key.pem   # Backend service private key
├── backend-subscriber-cert.pem  # Backend service certificate
└── certificate_summary.json     # Summary of all certificates
```

## Security Configuration

### MQTT Broker Configuration

The broker uses certificate Common Names for authentication:

```conf
# Enable certificate requirement
require_certificate true
use_identity_as_username true

# Certificate files
cafile /etc/mosquitto/ca_certificates/ca.crt
certfile /etc/mosquitto/certs/broker.crt
keyfile /etc/mosquitto/certs/broker.key

# TLS configuration
tls_version tlsv1.2
```

### Access Control List (ACL)

The ACL uses certificate Common Names for topic permissions:

```conf
# Device BIN-001 can only publish to its own topics
user CN=BIN-001
pattern write smartcity/+/+/bin/BIN-001/+
pattern read smartcity/+/+/bin/BIN-001/command
pattern read smartcity/+/+/bin/BIN-001/config

# Backend can subscribe to all telemetry
user CN=backend-subscriber
pattern read smartcity/+/+/+/+/telemetry
pattern read smartcity/+/+/+/+/state
pattern read smartcity/+/+/+/+/alert
```

## Key Management Best Practices

### Root CA Security
1. **Air-gapped Generation**: Generate Root CA on isolated system
2. **Secure Storage**: Store private key on encrypted, offline media
3. **Physical Security**: Use HSMs or secure vaults for storage
4. **Access Control**: Require multiple authorized personnel for access

### Intermediate CA Security
1. **HSM Protection**: Use Hardware Security Modules for key storage
2. **Access Logging**: Log all certificate signing operations
3. **Automated Renewal**: Implement automated certificate renewal
4. **Revocation Lists**: Maintain and distribute CRLs

### Device Security
1. **Secure Provisioning**: Load certificates during manufacturing
2. **Hardware Protection**: Use secure elements for key storage
3. **Certificate Pinning**: Pin intermediate CA certificate
4. **Automatic Renewal**: Implement OTA certificate updates

## Certificate Lifecycle Management

### Certificate Renewal

Devices should renew certificates before expiration:

```bash
# Check certificate expiration
openssl x509 -in device-cert.pem -noout -dates

# Generate new certificate for existing device
python3 generate_certificates.py \
  --device-id BIN-001 \
  --device-type smart_bin \
  --renew
```

### Certificate Revocation

To revoke a compromised certificate:

1. Add certificate serial number to CRL
2. Update and distribute CRL to all MQTT brokers
3. Configure automatic CRL checking in broker

### Monitoring and Alerting

Monitor certificate health:

```bash
# Check all certificates for expiration
find certificates/ -name "*.pem" -exec openssl x509 -in {} -noout -subject -dates \;

# Set up monitoring alerts for certificates expiring in 30 days
```

## Integration with IoT Devices

### ESP32 Implementation

Example certificate loading in ESP32 firmware:

```cpp
// Load certificates from SPIFFS
File ca = SPIFFS.open("/ca.crt", "r");
File cert = SPIFFS.open("/device.crt", "r");
File key = SPIFFS.open("/device.key", "r");

String ca_string = ca.readString();
String cert_string = cert.readString();
String key_string = key.readString();

// Configure TLS client
espClient.setCACert(ca_string.c_str());
espClient.setCertificate(cert_string.c_str());
espClient.setPrivateKey(key_string.c_str());
```

### Certificate Validation

Verify certificate chain:

```bash
# Verify device certificate against CA chain
openssl verify -CAfile ca-chain.pem device-cert.pem

# Check certificate details
openssl x509 -in device-cert.pem -text -noout
```

## Security Considerations

### Cryptographic Strength
- **RSA Keys**: 2048-bit minimum for devices, 4096-bit for CAs
- **ECC Alternative**: P-256 for devices, P-384 for CAs
- **Hash Algorithm**: SHA-256 minimum
- **TLS Version**: TLS 1.2 minimum, TLS 1.3 preferred

### Network Security
- **MQTT over TLS**: Always use port 8883 (MQTTS)
- **Certificate Pinning**: Pin intermediate CA certificate
- **Network Segmentation**: Isolate IoT traffic
- **Firewall Rules**: Restrict access to MQTT broker

### Operational Security
- **Logging**: Log all certificate operations and MQTT connections
- **Monitoring**: Monitor for expired or invalid certificates
- **Backup**: Secure backup of all certificate materials
- **Incident Response**: Plan for certificate compromise scenarios

## Compliance and Standards

This implementation follows:
- **NIST Cybersecurity Framework**: Core security principles
- **IEEE 802.1AR**: Device identity standards
- **IEC 62443**: Industrial cybersecurity standards
- **ISO 27001**: Information security management

## Tools and Scripts

### Verification Script

```bash
#!/bin/bash
# verify_certificates.sh - Verify certificate chain and validity

for cert in devices/*/device-cert.pem; do
    echo "Checking $cert"
    openssl verify -CAfile intermediate/ca-chain.pem "$cert"
    openssl x509 -in "$cert" -noout -dates
done
```

### Monitoring Script

```bash
#!/bin/bash
# monitor_expiry.sh - Check for certificates expiring soon

WARN_DAYS=30
find certificates/ -name "*.pem" | while read cert; do
    expiry=$(openssl x509 -in "$cert" -noout -enddate | cut -d= -f2)
    expiry_epoch=$(date -d "$expiry" +%s)
    current_epoch=$(date +%s)
    days_left=$(( (expiry_epoch - current_epoch) / 86400 ))
    
    if [ $days_left -lt $WARN_DAYS ]; then
        echo "WARNING: $cert expires in $days_left days"
    fi
done
```

## Troubleshooting

### Common Issues

1. **Certificate Verification Failed**
   ```bash
   # Check certificate chain
   openssl verify -CAfile ca-chain.pem device-cert.pem
   
   # Check if certificate is expired
   openssl x509 -in device-cert.pem -noout -dates
   ```

2. **TLS Handshake Failed**
   ```bash
   # Test TLS connection
   openssl s_client -connect mqtt.server.com:8883 \
     -cert device-cert.pem -key device-key.pem \
     -CAfile ca-chain.pem
   ```

3. **Permission Denied**
   ```bash
   # Check certificate Common Name
   openssl x509 -in device-cert.pem -noout -subject
   
   # Verify ACL configuration matches CN
   ```

## References

- [RFC 5280](https://tools.ietf.org/html/rfc5280) - X.509 Certificate Profile
- [RFC 8446](https://tools.ietf.org/html/rfc8446) - TLS 1.3 Specification
- [MQTT 5.0 Specification](https://docs.oasis-open.org/mqtt/mqtt/v5.0/mqtt-v5.0.html)
- [NIST SP 800-57](https://csrc.nist.gov/publications/detail/sp/800-57-part-1/rev-5/final) - Key Management Guidelines
