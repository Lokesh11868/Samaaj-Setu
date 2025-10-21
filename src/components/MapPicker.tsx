import { useState, useEffect } from 'react';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Type definitions for Leaflet
declare global {
  namespace JSX {
    interface IntrinsicElements {
      'div': React.DetailedHTMLProps<React.HTMLAttributes<HTMLDivElement>, HTMLDivElement>;
    }
  }
}

// Fix for Leaflet marker icons in Next.js
if (typeof window !== 'undefined') {
  // @ts-ignore
  delete L.Icon.Default.prototype._getIconUrl;
  // @ts-ignore
  L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
    iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  });
}

interface MapPickerProps {
  onLocationSelect: (lat: number, lng: number) => void;
  onLocationConfirm?: (lat: number, lng: number, address: string) => void;
  initialPosition?: [number, number];
  className?: string;
  style?: React.CSSProperties;
}

const MapPicker: React.FC<MapPickerProps> = ({
  onLocationSelect,
  onLocationConfirm,
  initialPosition,
  className = '',
  style = {}
}) => {
  const [position, setPosition] = useState<[number, number] | null>(initialPosition || null);
  const [address, setAddress] = useState<string>('');
  const [isLoadingAddress, setIsLoadingAddress] = useState(false);
  const [isClient, setIsClient] = useState(false);
  const [MapComponents, setMapComponents] = useState<{
    MapContainer: any;
    TileLayer: any;
    Marker: any;
    Popup: any;
    useMapEvents: any;
  } | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    
    setIsClient(true);
    
    // Dynamically import all required components
    const setupMap = async () => {
      try {
        // Only import react-leaflet since we're handling Leaflet setup globally
        const { MapContainer, TileLayer, Marker, Popup, useMapEvents } = await import('react-leaflet');
        
        setMapComponents({
          MapContainer,
          TileLayer,
          Marker,
          Popup,
          useMapEvents
        });
      } catch (error) {
        console.error('Error loading map components:', error);
      }
    };
    
    setupMap();
  }, []);
  
  // Update position when initialPosition changes
  useEffect(() => {
    if (initialPosition) {
      setPosition(initialPosition);
    }
  }, [initialPosition]);
  
  // Handle map click events
  const handleMapClick = async (e: any) => {
    console.log('Map clicked:', e);
    if (!e.latlng) {
      console.log('No latlng in event:', e);
      return;
    }
    
    const newPos: [number, number] = [e.latlng.lat, e.latlng.lng];
    console.log('Setting position:', newPos);
    setPosition(newPos);
    onLocationSelect(newPos[0], newPos[1]);
    
    // Fetch address for the clicked location
    setIsLoadingAddress(true);
    try {
      const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${newPos[0]}&lon=${newPos[1]}`);
      const data = await response.json();
      const fetchedAddress = data.display_name || 'Address not found';
      setAddress(fetchedAddress);
    } catch (error) {
      console.error('Error fetching address:', error);
      setAddress('Unable to fetch address');
    } finally {
      setIsLoadingAddress(false);
    }
  };

  // Handle location confirmation
  const handleConfirmLocation = () => {
    if (position && onLocationConfirm) {
      onLocationConfirm(position[0], position[1], address);
    }
  };

  if (!isClient || !MapComponents) {
    return (
      <div className={`${className} bg-gray-100 dark:bg-gray-800 rounded-lg flex items-center justify-center`} style={style}>
        <p className="text-gray-600 dark:text-gray-300">Loading map...</p>
      </div>
    );
  }

  const { MapContainer, TileLayer, Marker, Popup } = MapComponents;
  const center = position || initialPosition || [0, 0];
  const zoom = position ? 15 : 2;

  // Custom component to handle map clicks
  const MapClickHandler = () => {
    MapComponents.useMapEvents({
      click: (e: any) => {
        console.log('Map clicked via useMapEvents:', e);
        handleMapClick(e);
      },
    });
    
    return null;
  };

  return (
    <div className={`${className} relative z-0`} style={style}>
      <MapContainer
        center={center}
        zoom={zoom}
        className="h-full w-full rounded-lg"
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        />
        <MapClickHandler />
        {position && (
          <Marker position={position}>
            <Popup>
              <div className="font-medium">Selected Location</div>
              <div>Lat: {position[0].toFixed(6)}</div>
              <div>Lng: {position[1].toFixed(6)}</div>
            </Popup>
          </Marker>
        )}
      </MapContainer>
      
      {/* Address display and confirmation button at bottom of map */}
      {position && (
        <div className="absolute bottom-0 left-0 right-0 bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 p-4 rounded-b-lg">
          <div className="mb-3">
            <h4 className="font-medium text-gray-900 dark:text-white mb-1">Selected Location</h4>
            {isLoadingAddress ? (
              <p className="text-sm text-gray-600 dark:text-gray-300">Loading address...</p>
            ) : (
              <p className="text-sm text-gray-600 dark:text-gray-300">{address}</p>
            )}
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Lat: {position[0].toFixed(6)}, Lng: {position[1].toFixed(6)}
            </p>
          </div>
          <button
            onClick={handleConfirmLocation}
            disabled={isLoadingAddress || !address}
            className="w-full bg-blue-500 hover:bg-blue-600 disabled:bg-gray-400 disabled:cursor-not-allowed text-white font-medium py-2 px-4 rounded-lg transition-colors"
          >
            {isLoadingAddress ? 'Loading...' : 'Set This Location'}
          </button>
        </div>
      )}
    </div>
  );
};

export default MapPicker;
