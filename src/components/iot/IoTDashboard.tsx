import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Wifi, 
  WifiOff, 
  Battery, 
  BatteryLow, 
  Thermometer, 
  Droplets, 
  Volume2, 
  Lightbulb,
  Trash2,
  Car,
  Activity,
  AlertTriangle,
  CheckCircle,
  Clock,
  TrendingUp,
  TrendingDown
} from 'lucide-react';
import { useStore } from '../../store/useStore';

interface IoTDevice {
  id: string;
  name: string;
  type: 'smart_bin' | 'street_light' | 'air_quality' | 'traffic_monitor' | 'water_quality' | 'noise_meter';
  location: {
    lat: number;
    lng: number;
    address: string;
  };
  status: 'online' | 'offline' | 'maintenance';
  battery: number;
  lastUpdate: Date;
  data: {
    [key: string]: any;
  };
  alerts: string[];
}

const IoTDashboard: React.FC = () => {
  const [devices, setDevices] = useState<IoTDevice[]>([]);
  const [selectedDevice, setSelectedDevice] = useState<IoTDevice | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'online' | 'offline' | 'maintenance'>('all');
  const { updateIoTDevice } = useStore();

  // Mock IoT devices data
  const mockDevices: IoTDevice[] = [
    {
      id: '1',
      name: 'Smart Bin - Sector 15',
      type: 'smart_bin',
      location: {
        lat: 28.6139,
        lng: 77.2090,
        address: 'Sector 15, Gurgaon'
      },
      status: 'online',
      battery: 85,
      lastUpdate: new Date(),
      data: {
        fillLevel: 75,
        weight: 45.2,
        temperature: 28,
        humidity: 65
      },
      alerts: ['Fill level above 70%']
    },
    {
      id: '2',
      name: 'Street Light - MG Road',
      type: 'street_light',
      location: {
        lat: 28.6140,
        lng: 77.2091,
        address: 'MG Road, Gurgaon'
      },
      status: 'online',
      battery: 92,
      lastUpdate: new Date(),
      data: {
        brightness: 85,
        energyConsumption: 12.5,
        temperature: 32,
        onTime: '18:30',
        offTime: '06:00'
      },
      alerts: []
    },
    {
      id: '3',
      name: 'Air Quality Monitor - Central Park',
      type: 'air_quality',
      location: {
        lat: 28.6141,
        lng: 77.2092,
        address: 'Central Park, Gurgaon'
      },
      status: 'online',
      battery: 78,
      lastUpdate: new Date(),
      data: {
        pm25: 45,
        pm10: 78,
        co2: 420,
        no2: 25,
        o3: 65,
        aqi: 85
      },
      alerts: ['PM2.5 levels moderate']
    },
    {
      id: '4',
      name: 'Traffic Monitor - Cyber City',
      type: 'traffic_monitor',
      location: {
        lat: 28.6142,
        lng: 77.2093,
        address: 'Cyber City, Gurgaon'
      },
      status: 'online',
      battery: 88,
      lastUpdate: new Date(),
      data: {
        vehicleCount: 1250,
        averageSpeed: 35,
        congestionLevel: 'moderate',
        signalStatus: 'green'
      },
      alerts: []
    },
    {
      id: '5',
      name: 'Water Quality Sensor - Sector 29',
      type: 'water_quality',
      location: {
        lat: 28.6143,
        lng: 77.2094,
        address: 'Sector 29, Gurgaon'
      },
      status: 'maintenance',
      battery: 45,
      lastUpdate: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
      data: {
        ph: 7.2,
        turbidity: 2.1,
        chlorine: 0.8,
        temperature: 24
      },
      alerts: ['Maintenance required', 'Low battery']
    },
    {
      id: '6',
      name: 'Noise Meter - Metro Station',
      type: 'noise_meter',
      location: {
        lat: 28.6144,
        lng: 77.2095,
        address: 'Metro Station, Gurgaon'
      },
      status: 'offline',
      battery: 15,
      lastUpdate: new Date(Date.now() - 6 * 60 * 60 * 1000), // 6 hours ago
      data: {
        decibelLevel: 0,
        peakLevel: 0,
        averageLevel: 0
      },
      alerts: ['Device offline', 'Critical battery level']
    }
  ];

  useEffect(() => {
    // Simulate loading and real-time updates
    const loadDevices = async () => {
      setIsLoading(true);
      await new Promise(resolve => setTimeout(resolve, 1000));
      setDevices(mockDevices);
      setIsLoading(false);
    };

    loadDevices();

    // Simulate real-time updates
    const interval = setInterval(() => {
      setDevices(prevDevices => 
        prevDevices.map(device => ({
          ...device,
          data: {
            ...device.data,
            // Simulate data changes
            ...(device.type === 'smart_bin' && { fillLevel: Math.min(100, device.data.fillLevel + Math.random() * 2) }),
            ...(device.type === 'air_quality' && { 
              pm25: Math.max(10, device.data.pm25 + (Math.random() - 0.5) * 10),
              aqi: Math.max(20, device.data.aqi + (Math.random() - 0.5) * 20)
            }),
            ...(device.type === 'traffic_monitor' && { 
              vehicleCount: Math.max(0, device.data.vehicleCount + Math.floor((Math.random() - 0.5) * 100))
            })
          },
          lastUpdate: new Date()
        }))
      );
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const getDeviceIcon = (type: string) => {
    switch (type) {
      case 'smart_bin': return <Trash2 className="w-5 h-5" />;
      case 'street_light': return <Lightbulb className="w-5 h-5" />;
      case 'air_quality': return <Activity className="w-5 h-5" />;
      case 'traffic_monitor': return <Car className="w-5 h-5" />;
      case 'water_quality': return <Droplets className="w-5 h-5" />;
      case 'noise_meter': return <Volume2 className="w-5 h-5" />;
      default: return <Activity className="w-5 h-5" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'online': return 'text-green-400 bg-green-500/20 border-green-500/30';
      case 'offline': return 'text-red-400 bg-red-500/20 border-red-500/30';
      case 'maintenance': return 'text-yellow-400 bg-yellow-500/20 border-yellow-500/30';
      default: return 'text-gray-400 bg-gray-500/20 border-gray-500/30';
    }
  };

  const getBatteryColor = (battery: number) => {
    if (battery > 60) return 'text-green-400';
    if (battery > 30) return 'text-yellow-400';
    return 'text-red-400';
  };

  const getBatteryIcon = (battery: number) => {
    if (battery > 60) return <Battery className="w-4 h-4" />;
    return <BatteryLow className="w-4 h-4" />;
  };

  const filteredDevices = devices.filter(device => {
    if (filter === 'all') return true;
    return device.status === filter;
  });

  const getDeviceDataDisplay = (device: IoTDevice) => {
    switch (device.type) {
      case 'smart_bin':
        return (
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-sm text-gray-400">Fill Level</span>
              <span className="text-sm text-white">{device.data.fillLevel}%</span>
            </div>
            <div className="w-full bg-gray-700 rounded-full h-2">
              <div 
                className={`h-2 rounded-full ${
                  device.data.fillLevel > 80 ? 'bg-red-500' : 
                  device.data.fillLevel > 60 ? 'bg-yellow-500' : 'bg-green-500'
                }`}
                style={{ width: `${device.data.fillLevel}%` }}
              />
            </div>
            <div className="flex justify-between text-xs text-gray-400">
              <span>Weight: {device.data.weight}kg</span>
              <span>Temp: {device.data.temperature}°C</span>
            </div>
          </div>
        );
      
      case 'air_quality':
        return (
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-sm text-gray-400">AQI</span>
              <span className={`text-sm font-semibold ${
                device.data.aqi > 100 ? 'text-red-400' : 
                device.data.aqi > 50 ? 'text-yellow-400' : 'text-green-400'
              }`}>
                {device.data.aqi}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>PM2.5: {device.data.pm25}</div>
              <div>PM10: {device.data.pm10}</div>
              <div>CO2: {device.data.co2}</div>
              <div>NO2: {device.data.no2}</div>
            </div>
          </div>
        );
      
      case 'traffic_monitor':
        return (
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-sm text-gray-400">Vehicles/hr</span>
              <span className="text-sm text-white">{device.data.vehicleCount}</span>
            </div>
            <div className="flex justify-between text-xs text-gray-400">
              <span>Speed: {device.data.averageSpeed} km/h</span>
              <span className={`capitalize ${
                device.data.congestionLevel === 'high' ? 'text-red-400' :
                device.data.congestionLevel === 'moderate' ? 'text-yellow-400' : 'text-green-400'
              }`}>
                {device.data.congestionLevel}
              </span>
            </div>
          </div>
        );
      
      default:
        return (
          <div className="text-sm text-gray-400">
            {Object.entries(device.data).slice(0, 3).map(([key, value]) => (
              <div key={key} className="flex justify-between">
                <span className="capitalize">{key.replace(/([A-Z])/g, ' $1')}</span>
                <span className="text-white">{value}</span>
              </div>
            ))}
          </div>
        );
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-400">Loading IoT devices...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">IoT Dashboard</h2>
          <p className="text-gray-400">Real-time monitoring of smart city infrastructure</p>
        </div>
        
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
            <span className="text-sm text-gray-400">
              {devices.filter(d => d.status === 'online').length} Online
            </span>
          </div>
          
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value as any)}
            className="bg-dark-700 border border-white/20 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-primary-500"
          >
            <option value="all">All Devices</option>
            <option value="online">Online</option>
            <option value="offline">Offline</option>
            <option value="maintenance">Maintenance</option>
          </select>
        </div>
      </div>

      {/* Device Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <AnimatePresence>
          {filteredDevices.map((device, index) => (
            <motion.div
              key={device.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ delay: index * 0.1 }}
              className="glass-card cursor-pointer hover:bg-white/10 transition-all duration-300"
              onClick={() => setSelectedDevice(device)}
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-gradient-to-r from-primary-500 to-secondary-500 rounded-lg flex items-center justify-center text-white">
                    {getDeviceIcon(device.type)}
                  </div>
                  <div>
                    <h3 className="text-white font-semibold">{device.name}</h3>
                    <p className="text-sm text-gray-400">{device.location.address}</p>
                  </div>
                </div>
                
                <div className="flex items-center space-x-2">
                  <div className={`px-2 py-1 rounded-full border text-xs font-medium ${getStatusColor(device.status)}`}>
                    {device.status === 'online' ? <CheckCircle className="w-3 h-3 inline mr-1" /> :
                     device.status === 'offline' ? <WifiOff className="w-3 h-3 inline mr-1" /> :
                     <Clock className="w-3 h-3 inline mr-1" />}
                    {device.status}
                  </div>
                </div>
              </div>

              {/* Device Data */}
              {getDeviceDataDisplay(device)}

              {/* Battery and Alerts */}
              <div className="flex items-center justify-between mt-4 pt-4 border-t border-white/10">
                <div className={`flex items-center space-x-1 ${getBatteryColor(device.battery)}`}>
                  {getBatteryIcon(device.battery)}
                  <span className="text-xs">{device.battery}%</span>
                </div>
                
                <div className="flex items-center space-x-2">
                  {device.alerts.length > 0 && (
                    <div className="flex items-center space-x-1 text-red-400">
                      <AlertTriangle className="w-3 h-3" />
                      <span className="text-xs">{device.alerts.length}</span>
                    </div>
                  )}
                  
                  <div className="flex items-center space-x-1 text-gray-400">
                    <Clock className="w-3 h-3" />
                    <span className="text-xs">
                      {device.lastUpdate.toLocaleTimeString()}
                    </span>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Device Detail Modal */}
      <AnimatePresence>
        {selectedDevice && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50"
            onClick={() => setSelectedDevice(null)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="glass-card max-w-2xl w-full max-h-[80vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 bg-gradient-to-r from-primary-500 to-secondary-500 rounded-lg flex items-center justify-center text-white">
                    {getDeviceIcon(selectedDevice.type)}
                  </div>
                  <div>
                    <h3 className="text-xl font-semibold text-white">{selectedDevice.name}</h3>
                    <p className="text-gray-400">{selectedDevice.location.address}</p>
                  </div>
                </div>
                
                <button
                  onClick={() => setSelectedDevice(null)}
                  className="text-gray-400 hover:text-white transition-colors"
                >
                  ×
                </button>
              </div>

              {/* Detailed Data */}
              <div className="space-y-6">
                <div>
                  <h4 className="text-lg font-semibold text-white mb-3">Device Data</h4>
                  <div className="grid grid-cols-2 gap-4">
                    {Object.entries(selectedDevice.data).map(([key, value]) => (
                      <div key={key} className="glass p-3 rounded-lg">
                        <div className="text-sm text-gray-400 capitalize">
                          {key.replace(/([A-Z])/g, ' $1')}
                        </div>
                        <div className="text-white font-semibold">{value}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {selectedDevice.alerts.length > 0 && (
                  <div>
                    <h4 className="text-lg font-semibold text-white mb-3">Alerts</h4>
                    <div className="space-y-2">
                      {selectedDevice.alerts.map((alert, index) => (
                        <div key={index} className="flex items-center space-x-2 p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
                          <AlertTriangle className="w-4 h-4 text-red-400" />
                          <span className="text-red-400 text-sm">{alert}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default IoTDashboard;
