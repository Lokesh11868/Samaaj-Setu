#!/usr/bin/env python3
"""
Certificate Generation Script for MQTT+mTLS Implementation
Smart City IoT Platform

This script demonstrates how to generate certificates for the mTLS implementation
in the IoT subsystem. It creates a certificate hierarchy with:
- Root CA (offline)
- Intermediate CA
- Device certificates
- Broker certificates
"""

import os
import subprocess
import argparse
import datetime
import json
import shutil
from pathlib import Path

# Configuration
CONFIG = {
    "ca": {
        "country": "IN",
        "state": "Jharkhand",
        "locality": "Ranchi",
        "organization": "Smart City Initiative",
        "organizational_unit": "IoT Security",
        "common_name": "Smart City Root CA",
        "email": "security@smartcity.gov.in",
        "validity_days": 3650  # 10 years
    },
    "intermediate_ca": {
        "country": "IN",
        "state": "Jharkhand",
        "locality": "Ranchi",
        "organization": "Smart City Initiative",
        "organizational_unit": "IoT Device Authority",
        "common_name": "Smart City Intermediate CA",
        "email": "devices@smartcity.gov.in",
        "validity_days": 1825  # 5 years
    },
    "device": {
        "country": "IN",
        "state": "Jharkhand",
        "locality": "Ranchi",
        "organization": "Smart City Initiative",
        "organizational_unit": "IoT Devices",
        "validity_days": 730  # 2 years
    },
    "broker": {
        "country": "IN",
        "state": "Jharkhand",
        "locality": "Ranchi",
        "organization": "Smart City Initiative",
        "organizational_unit": "IoT Infrastructure",
        "common_name": "mqtt.smartcity.gov.in",
        "email": "admin@smartcity.gov.in",
        "validity_days": 730,  # 2 years
        "san": ["DNS:mqtt.smartcity.gov.in", "DNS:mqtt-1.smartcity.gov.in", 
                "DNS:mqtt-2.smartcity.gov.in", "IP:192.168.1.10"]
    }
}


class CertificateGenerator:
    def __init__(self, output_dir):
        self.output_dir = Path(output_dir)
        self.ca_dir = self.output_dir / "ca"
        self.intermediate_dir = self.output_dir / "intermediate"
        self.device_dir = self.output_dir / "devices"
        self.broker_dir = self.output_dir / "brokers"
        
        # Create directory structure
        for directory in [self.ca_dir, self.intermediate_dir, self.device_dir, self.broker_dir]:
            os.makedirs(directory, exist_ok=True)
            
        # Create CA private directories
        for directory in [self.ca_dir / "private", self.intermediate_dir / "private"]:
            os.makedirs(directory, exist_ok=True)
            os.chmod(directory, 0o700)  # Secure permissions

    def generate_root_ca(self):
        """Generate the root CA certificate and private key"""
        print("Generating Root CA...")
        
        # Generate private key
        key_path = self.ca_dir / "private" / "ca.key"
        self._generate_private_key(key_path)
        
        # Generate self-signed certificate
        cert_path = self.ca_dir / "ca.crt"
        subject = self._format_subject(CONFIG["ca"])
        
        subprocess.run([
            "openssl", "req", "-new", "-x509", "-days", str(CONFIG["ca"]["validity_days"]),
            "-key", key_path, "-out", cert_path,
            "-subj", subject
        ], check=True)
        
        print(f"Root CA certificate generated: {cert_path}")
        return key_path, cert_path
    
    def generate_intermediate_ca(self, ca_key, ca_cert):
        """Generate intermediate CA certificate signed by root CA"""
        print("Generating Intermediate CA...")
        
        # Generate private key
        key_path = self.intermediate_dir / "private" / "intermediate.key"
        self._generate_private_key(key_path)
        
        # Generate CSR
        csr_path = self.intermediate_dir / "intermediate.csr"
        subject = self._format_subject(CONFIG["intermediate_ca"])
        
        subprocess.run([
            "openssl", "req", "-new", "-key", key_path, "-out", csr_path,
            "-subj", subject
        ], check=True)
        
        # Sign CSR with root CA
        cert_path = self.intermediate_dir / "intermediate.crt"
        
        subprocess.run([
            "openssl", "x509", "-req", "-days", str(CONFIG["intermediate_ca"]["validity_days"]),
            "-in", csr_path, "-CA", ca_cert, "-CAkey", ca_key, "-CAcreateserial",
            "-out", cert_path
        ], check=True)
        
        print(f"Intermediate CA certificate generated: {cert_path}")
        return key_path, cert_path
    
    def generate_device_certificate(self, device_id, intermediate_key, intermediate_cert):
        """Generate a certificate for an IoT device"""
        print(f"Generating certificate for device {device_id}...")
        
        device_config = CONFIG["device"].copy()
        device_config["common_name"] = f"device-{device_id}"
        
        device_dir = self.device_dir / device_id
        os.makedirs(device_dir, exist_ok=True)
        
        # Generate private key
        key_path = device_dir / f"{device_id}.key"
        self._generate_private_key(key_path, bits=2048)  # Smaller key for devices
        
        # Generate CSR
        csr_path = device_dir / f"{device_id}.csr"
        subject = self._format_subject(device_config)
        
        subprocess.run([
            "openssl", "req", "-new", "-key", key_path, "-out", csr_path,
            "-subj", subject
        ], check=True)
        
        # Sign CSR with intermediate CA
        cert_path = device_dir / f"{device_id}.crt"
        
        subprocess.run([
            "openssl", "x509", "-req", "-days", str(device_config["validity_days"]),
            "-in", csr_path, "-CA", intermediate_cert, "-CAkey", intermediate_key, 
            "-CAcreateserial", "-out", cert_path
        ], check=True)
        
        # Create full chain
        chain_path = device_dir / f"{device_id}.chain.pem"
        with open(chain_path, 'w') as chain_file:
            with open(cert_path, 'r') as cert_file:
                chain_file.write(cert_file.read())
            with open(intermediate_cert, 'r') as intermediate_file:
                chain_file.write(intermediate_file.read())
        
        print(f"Device certificate generated: {cert_path}")
        return key_path, cert_path, chain_path
    
    def generate_broker_certificate(self, broker_id, intermediate_key, intermediate_cert):
        """Generate a certificate for an MQTT broker with SAN extensions"""
        print(f"Generating certificate for broker {broker_id}...")
        
        broker_config = CONFIG["broker"].copy()
        broker_dir = self.broker_dir / broker_id
        os.makedirs(broker_dir, exist_ok=True)
        
        # Generate private key
        key_path = broker_dir / f"{broker_id}.key"
        self._generate_private_key(key_path)
        
        # Create OpenSSL config with SAN
        openssl_conf = broker_dir / "openssl.cnf"
        with open(openssl_conf, 'w') as f:
            f.write("""
[req]
distinguished_name = req_distinguished_name
req_extensions = v3_req
prompt = no

[req_distinguished_name]
C = {country}
ST = {state}
L = {locality}
O = {organization}
OU = {organizational_unit}
CN = {common_name}
emailAddress = {email}

[v3_req]
keyUsage = keyEncipherment, dataEncipherment
extendedKeyUsage = serverAuth
subjectAltName = @alt_names

[alt_names]
""".format(**broker_config))
            
            for i, san in enumerate(broker_config["san"]):
                f.write(f"{san}\n")
        
        # Generate CSR with SAN
        csr_path = broker_dir / f"{broker_id}.csr"
        
        subprocess.run([
            "openssl", "req", "-new", "-key", key_path, "-out", csr_path,
            "-config", openssl_conf
        ], check=True)
        
        # Sign CSR with intermediate CA
        cert_path = broker_dir / f"{broker_id}.crt"
        
        subprocess.run([
            "openssl", "x509", "-req", "-days", str(broker_config["validity_days"]),
            "-in", csr_path, "-CA", intermediate_cert, "-CAkey", intermediate_key,
            "-CAcreateserial", "-out", cert_path,
            "-extensions", "v3_req", "-extfile", openssl_conf
        ], check=True)
        
        # Create full chain
        chain_path = broker_dir / f"{broker_id}.chain.pem"
        with open(chain_path, 'w') as chain_file:
            with open(cert_path, 'r') as cert_file:
                chain_file.write(cert_file.read())
            with open(intermediate_cert, 'r') as intermediate_file:
                chain_file.write(intermediate_file.read())
        
        print(f"Broker certificate generated: {cert_path}")
        return key_path, cert_path, chain_path
    
    def generate_device_bundle(self, device_id, key_path, chain_path, ca_cert):
        """Create a bundle for deployment to device"""
        print(f"Creating deployment bundle for device {device_id}...")
        
        bundle_dir = self.output_dir / "bundles" / device_id
        os.makedirs(bundle_dir, exist_ok=True)
        
        # Copy files to bundle
        shutil.copy(key_path, bundle_dir / "device.key")
        shutil.copy(chain_path, bundle_dir / "device.crt")
        shutil.copy(ca_cert, bundle_dir / "ca.crt")
        
        # Create metadata
        metadata = {
            "device_id": device_id,
            "created_at": datetime.datetime.now().isoformat(),
            "expires_at": (datetime.datetime.now() + 
                          datetime.timedelta(days=CONFIG["device"]["validity_days"])).isoformat(),
            "mqtt_endpoint": "mqtts://mqtt.smartcity.gov.in:8883"
        }
        
        with open(bundle_dir / "device_metadata.json", 'w') as f:
            json.dump(metadata, f, indent=2)
        
        print(f"Device bundle created: {bundle_dir}")
        return bundle_dir
    
    def _generate_private_key(self, key_path, bits=4096):
        """Generate a private key"""
        subprocess.run([
            "openssl", "genrsa", "-out", key_path, str(bits)
        ], check=True)
        os.chmod(key_path, 0o600)  # Secure permissions
    
    def _format_subject(self, config):
        """Format the subject string for OpenSSL"""
        return f"/C={config['country']}/ST={config['state']}/L={config['locality']}/O={config['organization']}/OU={config['organizational_unit']}/CN={config['common_name']}/emailAddress={config['email']}"


def main():
    parser = argparse.ArgumentParser(description="Generate certificates for MQTT+mTLS")
    parser.add_argument("--output", default="./certificates", help="Output directory")
    parser.add_argument("--devices", default="AQ-047,BIN-223,LGT-884", 
                        help="Comma-separated list of device IDs")
    parser.add_argument("--brokers", default="broker-1", 
                        help="Comma-separated list of broker IDs")
    
    args = parser.parse_args()
    
    generator = CertificateGenerator(args.output)
    
    # Generate certificate hierarchy
    ca_key, ca_cert = generator.generate_root_ca()
    intermediate_key, intermediate_cert = generator.generate_intermediate_ca(ca_key, ca_cert)
    
    # Generate device certificates
    for device_id in args.devices.split(","):
        key, cert, chain = generator.generate_device_certificate(
            device_id, intermediate_key, intermediate_cert)
        generator.generate_device_bundle(device_id, key, chain, ca_cert)
    
    # Generate broker certificates
    for broker_id in args.brokers.split(","):
        generator.generate_broker_certificate(broker_id, intermediate_key, intermediate_cert)
    
    print("\nCertificate generation complete!")
    print(f"Certificates stored in: {args.output}")


if __name__ == "__main__":
    main()
