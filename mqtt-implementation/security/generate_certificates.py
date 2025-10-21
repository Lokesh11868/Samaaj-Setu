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

class CertificateGenerator:
    def __init__(self, output_dir="./certificates"):
        self.output_dir = Path(output_dir)
        self.ca_dir = self.output_dir / "ca"
        self.intermediate_dir = self.output_dir / "intermediate"
        self.devices_dir = self.output_dir / "devices"
        self.broker_dir = self.output_dir / "broker"
        
        # Create directory structure
        for dir_path in [self.ca_dir, self.intermediate_dir, self.devices_dir, self.broker_dir]:
            dir_path.mkdir(parents=True, exist_ok=True)
        
        self.ca_config = {
            "country": "IN",
            "state": "Jharkhand",
            "city": "Ranchi",
            "organization": "Smart City Ranchi",
            "organizational_unit": "IoT Department",
            "common_name": "Smart City Root CA",
            "email": "admin@smartcity.ranchi.gov.in"
        }
        
        self.intermediate_config = {
            "country": "IN",
            "state": "Jharkhand", 
            "city": "Ranchi",
            "organization": "Smart City Ranchi",
            "organizational_unit": "IoT Department",
            "common_name": "Smart City Intermediate CA",
            "email": "iot@smartcity.ranchi.gov.in"
        }
    
    def generate_root_ca(self):
        """Generate Root CA certificate and private key"""
        print("Generating Root CA...")
        
        # Generate private key
        ca_key_path = self.ca_dir / "ca-key.pem"
        ca_cert_path = self.ca_dir / "ca-cert.pem"
        
        # Generate CA private key
        subprocess.run([
            "openssl", "genrsa", 
            "-out", str(ca_key_path),
            "4096"
        ], check=True)
        
        # Generate CA certificate
        subject = f"/C={self.ca_config['country']}/ST={self.ca_config['state']}/L={self.ca_config['city']}/O={self.ca_config['organization']}/OU={self.ca_config['organizational_unit']}/CN={self.ca_config['common_name']}/emailAddress={self.ca_config['email']}"
        
        subprocess.run([
            "openssl", "req", "-new", "-x509",
            "-key", str(ca_key_path),
            "-out", str(ca_cert_path),
            "-days", "7300",  # 20 years
            "-subj", subject,
            "-extensions", "v3_ca"
        ], check=True)
        
        print(f"Root CA generated at {ca_cert_path}")
        return ca_key_path, ca_cert_path
    
    def generate_intermediate_ca(self, root_key_path, root_cert_path):
        """Generate Intermediate CA certificate"""
        print("Generating Intermediate CA...")
        
        int_key_path = self.intermediate_dir / "intermediate-key.pem"
        int_csr_path = self.intermediate_dir / "intermediate-csr.pem"
        int_cert_path = self.intermediate_dir / "intermediate-cert.pem"
        
        # Generate intermediate private key
        subprocess.run([
            "openssl", "genrsa",
            "-out", str(int_key_path),
            "4096"
        ], check=True)
        
        # Generate CSR
        subject = f"/C={self.intermediate_config['country']}/ST={self.intermediate_config['state']}/L={self.intermediate_config['city']}/O={self.intermediate_config['organization']}/OU={self.intermediate_config['organizational_unit']}/CN={self.intermediate_config['common_name']}/emailAddress={self.intermediate_config['email']}"
        
        subprocess.run([
            "openssl", "req", "-new",
            "-key", str(int_key_path),
            "-out", str(int_csr_path),
            "-subj", subject
        ], check=True)
        
        # Sign with root CA
        subprocess.run([
            "openssl", "x509", "-req",
            "-in", str(int_csr_path),
            "-CA", str(root_cert_path),
            "-CAkey", str(root_key_path),
            "-CAcreateserial",
            "-out", str(int_cert_path),
            "-days", "3650",  # 10 years
            "-extensions", "v3_intermediate_ca",
            "-extfile", "/dev/stdin"
        ], input=b"""
[v3_intermediate_ca]
subjectKeyIdentifier = hash
authorityKeyIdentifier = keyid:always,issuer
basicConstraints = critical, CA:true, pathlen:0
keyUsage = critical, digitalSignature, cRLSign, keyCertSign
""", check=True)
        
        # Create certificate chain
        chain_path = self.intermediate_dir / "ca-chain.pem"
        with open(chain_path, 'w') as chain_file:
            with open(int_cert_path, 'r') as int_file:
                chain_file.write(int_file.read())
            with open(root_cert_path, 'r') as root_file:
                chain_file.write(root_file.read())
        
        print(f"Intermediate CA generated at {int_cert_path}")
        return int_key_path, int_cert_path, chain_path
    
    def generate_device_certificate(self, device_id, device_type, int_key_path, int_cert_path):
        """Generate device certificate"""
        print(f"Generating certificate for device {device_id}...")
        
        device_dir = self.devices_dir / device_id
        device_dir.mkdir(exist_ok=True)
        
        device_key_path = device_dir / "device-key.pem"
        device_csr_path = device_dir / "device-csr.pem"
        device_cert_path = device_dir / "device-cert.pem"
        
        # Generate device private key
        subprocess.run([
            "openssl", "genrsa",
            "-out", str(device_key_path),
            "2048"
        ], check=True)
        
        # Generate CSR
        subject = f"/C=IN/ST=Jharkhand/L=Ranchi/O=Smart City Ranchi/OU=IoT Devices/CN={device_id}"
        
        subprocess.run([
            "openssl", "req", "-new",
            "-key", str(device_key_path),
            "-out", str(device_csr_path),
            "-subj", subject
        ], check=True)
        
        # Create extensions file
        ext_content = f"""
basicConstraints = CA:FALSE
nsCertType = client
nsComment = "Smart City IoT Device Certificate"
subjectKeyIdentifier = hash
authorityKeyIdentifier = keyid,issuer
keyUsage = critical, nonRepudiation, digitalSignature, keyEncipherment
extendedKeyUsage = clientAuth
subjectAltName = @alt_names

[alt_names]
DNS.1 = {device_id}.smartcity.ranchi.gov.in
DNS.2 = {device_id}
URI.1 = urn:dev:{device_type}:{device_id}
"""
        
        ext_file_path = device_dir / "device.ext"
        with open(ext_file_path, 'w') as ext_file:
            ext_file.write(ext_content)
        
        # Sign with intermediate CA
        subprocess.run([
            "openssl", "x509", "-req",
            "-in", str(device_csr_path),
            "-CA", str(int_cert_path),
            "-CAkey", str(int_key_path),
            "-CAcreateserial",
            "-out", str(device_cert_path),
            "-days", "365",  # 1 year
            "-extensions", "v3_req",
            "-extfile", str(ext_file_path)
        ], check=True)
        
        print(f"Device certificate generated at {device_cert_path}")
        return device_key_path, device_cert_path
    
    def generate_broker_certificate(self, int_key_path, int_cert_path):
        """Generate MQTT broker certificate"""
        print("Generating MQTT broker certificate...")
        
        broker_key_path = self.broker_dir / "broker-key.pem"
        broker_csr_path = self.broker_dir / "broker-csr.pem"
        broker_cert_path = self.broker_dir / "broker-cert.pem"
        
        # Generate broker private key
        subprocess.run([
            "openssl", "genrsa",
            "-out", str(broker_key_path),
            "2048"
        ], check=True)
        
        # Generate CSR
        subject = "/C=IN/ST=Jharkhand/L=Ranchi/O=Smart City Ranchi/OU=IoT Infrastructure/CN=mqtt.smartcity.ranchi.gov.in"
        
        subprocess.run([
            "openssl", "req", "-new",
            "-key", str(broker_key_path),
            "-out", str(broker_csr_path),
            "-subj", subject
        ], check=True)
        
        # Create extensions file
        ext_content = """
basicConstraints = CA:FALSE
nsCertType = server
nsComment = "Smart City MQTT Broker Certificate"
subjectKeyIdentifier = hash
authorityKeyIdentifier = keyid,issuer:always
keyUsage = critical, digitalSignature, keyEncipherment
extendedKeyUsage = serverAuth
subjectAltName = @alt_names

[alt_names]
DNS.1 = mqtt.smartcity.ranchi.gov.in
DNS.2 = mqtt.smartcity.gov.in
DNS.3 = localhost
IP.1 = 127.0.0.1
IP.2 = 192.168.1.100
"""
        
        ext_file_path = self.broker_dir / "broker.ext"
        with open(ext_file_path, 'w') as ext_file:
            ext_file.write(ext_content)
        
        # Sign with intermediate CA
        subprocess.run([
            "openssl", "x509", "-req",
            "-in", str(broker_csr_path),
            "-CA", str(int_cert_path),
            "-CAkey", str(int_key_path),
            "-CAcreateserial",
            "-out", str(broker_cert_path),
            "-days", "730",  # 2 years
            "-extensions", "v3_req",
            "-extfile", str(ext_file_path)
        ], check=True)
        
        print(f"Broker certificate generated at {broker_cert_path}")
        return broker_key_path, broker_cert_path
    
    def generate_backend_certificate(self, int_key_path, int_cert_path):
        """Generate backend subscriber certificate"""
        print("Generating backend subscriber certificate...")
        
        backend_key_path = self.output_dir / "backend-subscriber-key.pem"
        backend_csr_path = self.output_dir / "backend-subscriber-csr.pem"
        backend_cert_path = self.output_dir / "backend-subscriber-cert.pem"
        
        # Generate backend private key
        subprocess.run([
            "openssl", "genrsa",
            "-out", str(backend_key_path),
            "2048"
        ], check=True)
        
        # Generate CSR
        subject = "/C=IN/ST=Jharkhand/L=Ranchi/O=Smart City Ranchi/OU=Backend Services/CN=backend-subscriber"
        
        subprocess.run([
            "openssl", "req", "-new",
            "-key", str(backend_key_path),
            "-out", str(backend_csr_path),
            "-subj", subject
        ], check=True)
        
        # Create extensions file
        ext_content = """
basicConstraints = CA:FALSE
nsCertType = client
nsComment = "Smart City Backend Subscriber Certificate"
subjectKeyIdentifier = hash
authorityKeyIdentifier = keyid,issuer
keyUsage = critical, nonRepudiation, digitalSignature, keyEncipherment
extendedKeyUsage = clientAuth
"""
        
        ext_file_path = self.output_dir / "backend.ext"
        with open(ext_file_path, 'w') as ext_file:
            ext_file.write(ext_content)
        
        # Sign with intermediate CA
        subprocess.run([
            "openssl", "x509", "-req",
            "-in", str(backend_csr_path),
            "-CA", str(int_cert_path),
            "-CAkey", str(int_key_path),
            "-CAcreateserial",
            "-out", str(backend_cert_path),
            "-days", "730",  # 2 years
            "-extensions", "v3_req",
            "-extfile", str(ext_file_path)
        ], check=True)
        
        print(f"Backend certificate generated at {backend_cert_path}")
        return backend_key_path, backend_cert_path
    
    def generate_device_list(self):
        """Generate a list of sample devices"""
        devices = [
            {"id": "BIN-001", "type": "smart_bin", "location": "Ward-1"},
            {"id": "BIN-002", "type": "smart_bin", "location": "Ward-1"},
            {"id": "BIN-003", "type": "smart_bin", "location": "Ward-2"},
            {"id": "AQ-001", "type": "air_quality", "location": "Ward-1"},
            {"id": "AQ-002", "type": "air_quality", "location": "Ward-2"},
            {"id": "AQ-003", "type": "air_quality", "location": "Ward-3"},
            {"id": "SL-001", "type": "street_light", "location": "Ward-1"},
            {"id": "SL-002", "type": "street_light", "location": "Ward-1"},
            {"id": "SL-003", "type": "street_light", "location": "Ward-2"},
            {"id": "WQ-001", "type": "water_quality", "location": "Ward-1"},
        ]
        
        return devices
    
    def generate_all_certificates(self):
        """Generate all certificates for the system"""
        print("Starting certificate generation for Smart City IoT Platform...")
        
        # Generate Root CA
        root_key, root_cert = self.generate_root_ca()
        
        # Generate Intermediate CA
        int_key, int_cert, ca_chain = self.generate_intermediate_ca(root_key, root_cert)
        
        # Generate broker certificate
        broker_key, broker_cert = self.generate_broker_certificate(int_key, int_cert)
        
        # Generate backend certificate
        backend_key, backend_cert = self.generate_backend_certificate(int_key, int_cert)
        
        # Generate device certificates
        devices = self.generate_device_list()
        device_certs = []
        
        for device in devices:
            device_key, device_cert = self.generate_device_certificate(
                device["id"], device["type"], int_key, int_cert
            )
            device_certs.append({
                "device": device,
                "key": device_key,
                "cert": device_cert
            })
        
        # Generate summary
        self.generate_summary(root_cert, ca_chain, broker_cert, backend_cert, device_certs)
        
        print("\nCertificate generation completed successfully!")
        print(f"All certificates are stored in: {self.output_dir}")
        
        return {
            "root_cert": root_cert,
            "ca_chain": ca_chain,
            "broker_cert": broker_cert,
            "backend_cert": backend_cert,
            "device_certs": device_certs
        }
    
    def generate_summary(self, root_cert, ca_chain, broker_cert, backend_cert, device_certs):
        """Generate a summary of all generated certificates"""
        summary = {
            "generation_date": datetime.datetime.now().isoformat(),
            "root_ca": str(root_cert),
            "ca_chain": str(ca_chain),
            "broker_certificate": str(broker_cert),
            "backend_certificate": str(backend_cert),
            "device_certificates": [
                {
                    "device_id": cert["device"]["id"],
                    "device_type": cert["device"]["type"],
                    "location": cert["device"]["location"],
                    "certificate": str(cert["cert"]),
                    "private_key": str(cert["key"])
                }
                for cert in device_certs
            ]
        }
        
        summary_path = self.output_dir / "certificate_summary.json"
        with open(summary_path, 'w') as f:
            json.dump(summary, f, indent=2)
        
        print(f"Certificate summary saved to {summary_path}")

def main():
    parser = argparse.ArgumentParser(description="Generate certificates for Smart City MQTT+mTLS")
    parser.add_argument("--output-dir", default="./certificates", 
                      help="Output directory for certificates")
    parser.add_argument("--device-id", help="Generate certificate for specific device")
    parser.add_argument("--device-type", help="Device type for specific device certificate")
    
    args = parser.parse_args()
    
    generator = CertificateGenerator(args.output_dir)
    
    if args.device_id and args.device_type:
        # Generate certificate for specific device
        if not os.path.exists(generator.intermediate_dir / "intermediate-key.pem"):
            print("Error: Intermediate CA not found. Please run full generation first.")
            return
        
        int_key = generator.intermediate_dir / "intermediate-key.pem"
        int_cert = generator.intermediate_dir / "intermediate-cert.pem"
        
        generator.generate_device_certificate(args.device_id, args.device_type, int_key, int_cert)
    else:
        # Generate all certificates
        generator.generate_all_certificates()

if __name__ == "__main__":
    main()