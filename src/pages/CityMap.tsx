import React, { useEffect, useRef, useState } from 'react';
import { GlassCard } from '../components/ui/GlassCard';
import { useT } from '../utils/i18n';
import { toast } from 'react-hot-toast';
import { MapPin, AlertTriangle, Clock, CheckCircle, Search, Navigation, X } from 'lucide-react';

interface Issue {
  _id: string;
  title: string;
  description: string;
  category: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  status: string;
  location: {
    coordinates: [number, number]; // [longitude, latitude]
    address?: string;
    ward?: string;
    city?: string;
  };
  createdAt: string;
  citizenTicketId?: string;
}

const CityMap: React.FC = () => {
  const t = useT();
  const mapRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);
  
  const [issues, setIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedSeverity, setSelectedSeverity] = useState<string>('all');
  const [locationSearch, setLocationSearch] = useState<string>('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState<{lat: number, lng: number, name: string} | null>(null);

  // Fetch issues from backend
  const fetchIssues = async () => {
    try {
      setLoading(true);
      console.log('Fetching issues from API...');
      
      // Try without credentials first to get all issues for the map
      const response = await fetch('http://localhost:5000/api/issues?limit=100', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch issues');
      }

      const data = await response.json();
      console.log('API Response:', data);
      
      if (data.success && data.data) {
        const fetchedIssues = data.data.issues || [];
        setIssues(fetchedIssues);
        console.log('Fetched issues:', fetchedIssues.length, 'issues');
        
        // Debug: Log first few issues to see their structure
        if (fetchedIssues.length > 0) {
          console.log('Sample issues:', fetchedIssues.slice(0, 3).map((issue: Issue) => ({
            title: issue.title,
            location: issue.location,
            coordinates: issue.location?.coordinates
          })));
          
          // Count issues with valid coordinates
          const issuesWithCoords = fetchedIssues.filter((issue: Issue) => 
            issue.location?.coordinates && 
            Array.isArray(issue.location.coordinates) && 
            issue.location.coordinates.length === 2
          );
          console.log(`${issuesWithCoords.length} out of ${fetchedIssues.length} issues have valid coordinates`);
        } else {
          console.log('No issues found in database');
        }
      } else {
        throw new Error(data.message || 'Failed to fetch issues');
      }
    } catch (error) {
      console.error('Error fetching issues:', error);
      toast.error('Failed to load issues on map');
    } finally {
      setLoading(false);
    }
  };

  // Get marker color based on severity
  const getMarkerColor = (severity: string) => {
    switch (severity) {
      case 'critical': return '#dc2626'; // red-600
      case 'high': return '#ea580c'; // orange-600
      case 'medium': return '#d97706'; // amber-600
      case 'low': return '#16a34a'; // green-600
      default: return '#6b7280'; // gray-500
    }
  };

  // Get status icon
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'resolved': return '✓';
      case 'in_progress': return '⚠';
      case 'assigned': return '👤';
      default: return '!';
    }
  };

  // Add markers to map
  const addMarkersToMap = (L: any, filteredIssues: Issue[]) => {
    console.log('Adding markers for', filteredIssues.length, 'issues');
    
    // Clear existing markers
    markersRef.current.forEach(marker => {
      mapInstanceRef.current.removeLayer(marker);
    });
    markersRef.current = [];

    filteredIssues.forEach((issue, index) => {
      console.log(`Issue ${index + 1}:`, {
        title: issue.title,
        location: issue.location,
        coordinates: issue.location?.coordinates
      });
      
      if (issue.location?.coordinates && issue.location.coordinates.length === 2) {
        const [longitude, latitude] = issue.location.coordinates;
        console.log(`Placing marker at: [${latitude}, ${longitude}] for issue: ${issue.title}`);
        
        // Create custom marker
        const markerColor = getMarkerColor(issue.severity);
        const statusIcon = getStatusIcon(issue.status);
        
        const customIcon = L.divIcon({
          className: 'custom-marker',
          html: `
            <div style="
              background-color: ${markerColor};
              width: 30px;
              height: 30px;
              border-radius: 50%;
              border: 3px solid white;
              display: flex;
              align-items: center;
              justify-content: center;
              color: white;
              font-weight: bold;
              font-size: 14px;
              box-shadow: 0 2px 8px rgba(0,0,0,0.3);
            ">${statusIcon}</div>
          `,
          iconSize: [30, 30],
          iconAnchor: [15, 15],
        });

        const marker = L.marker([latitude, longitude], { icon: customIcon });
        
        // Create popup content
        const popupContent = `
          <div style="min-width: 200px;">
            <h3 style="margin: 0 0 8px 0; font-weight: bold; color: #1f2937;">${issue.title}</h3>
            <p style="margin: 0 0 8px 0; color: #4b5563; font-size: 14px;">${issue.description.substring(0, 100)}${issue.description.length > 100 ? '...' : ''}</p>
            <div style="display: flex; flex-wrap: wrap; gap: 4px; margin-bottom: 8px;">
              <span style="background: ${markerColor}; color: white; padding: 2px 6px; border-radius: 12px; font-size: 12px;">${issue.severity.toUpperCase()}</span>
              <span style="background: #e5e7eb; color: #374151; padding: 2px 6px; border-radius: 12px; font-size: 12px;">${issue.category}</span>
              <span style="background: #dbeafe; color: #1e40af; padding: 2px 6px; border-radius: 12px; font-size: 12px;">${issue.status.replace('_', ' ').toUpperCase()}</span>
            </div>
            ${issue.location.address ? `<p style="margin: 0; color: #6b7280; font-size: 12px;"><strong>Address:</strong> ${issue.location.address}</p>` : ''}
            ${issue.citizenTicketId ? `<p style="margin: 4px 0 0 0; color: #6b7280; font-size: 12px;"><strong>Ticket ID:</strong> ${issue.citizenTicketId}</p>` : ''}
          </div>
        `;
        
        marker.bindPopup(popupContent);
        marker.addTo(mapInstanceRef.current);
        markersRef.current.push(marker);
      } else {
        console.log(`Issue "${issue.title}" has no valid coordinates:`, issue.location);
      }
    });
    
    console.log(`Successfully added ${markersRef.current.length} markers to the map`);
  };

  // Search for locations using Nominatim (OpenStreetMap geocoding)
  const searchLocation = async (query: string) => {
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }

    setIsSearching(true);
    try {
      // Use Nominatim API for geocoding (free alternative to Google Maps)
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=5&countrycodes=in&addressdetails=1`
      );
      
      if (response.ok) {
        const results = await response.json();
        setSearchResults(results.map((result: any) => ({
          lat: parseFloat(result.lat),
          lng: parseFloat(result.lon),
          name: result.display_name,
          address: result.address
        })));
      }
    } catch (error) {
      console.error('Error searching location:', error);
      toast.error('Failed to search location');
    } finally {
      setIsSearching(false);
    }
  };

  // Navigate to selected location on map
  const navigateToLocation = (location: {lat: number, lng: number, name: string}) => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.setView([location.lat, location.lng], 15);
      setSelectedLocation(location);
      setLocationSearch(location.name);
      setSearchResults([]);
      
      // Filter issues near this location (within ~2km radius)
      const nearbyIssues = issues.filter(issue => {
        if (!issue.location?.coordinates) return false;
        
        const [issueLng, issueLat] = issue.location.coordinates;
        const distance = calculateDistance(location.lat, location.lng, issueLat, issueLng);
        return distance <= 2; // 2km radius
      });
      
      toast.success(`Found ${nearbyIssues.length} issues near ${location.name.split(',')[0]}`);
    }
  };

  // Calculate distance between two coordinates (Haversine formula)
  const calculateDistance = (lat1: number, lng1: number, lat2: number, lng2: number) => {
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  };

  // Filter issues based on selected filters and location
  const getFilteredIssues = () => {
    let filtered = issues.filter(issue => {
      const categoryMatch = selectedCategory === 'all' || issue.category === selectedCategory;
      const severityMatch = selectedSeverity === 'all' || issue.severity === selectedSeverity;
      return categoryMatch && severityMatch;
    });

    // If a location is selected, filter by proximity
    if (selectedLocation) {
      filtered = filtered.filter(issue => {
        if (!issue.location?.coordinates) return false;
        
        const [issueLng, issueLat] = issue.location.coordinates;
        const distance = calculateDistance(selectedLocation.lat, selectedLocation.lng, issueLat, issueLng);
        return distance <= 2; // 2km radius
      });
    }

    return filtered;
  };

  // Initialize map
  useEffect(() => {
    const L = (window as any).L;
    if (!L || !mapRef.current) return;

    if (!mapInstanceRef.current) {
      // Default to Hyderabad coordinates where issues are located
      mapInstanceRef.current = L.map(mapRef.current).setView([17.380, 78.383], 13);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19,
      }).addTo(mapInstanceRef.current);
    }
  }, []);

  // Fetch issues on component mount
  useEffect(() => {
    fetchIssues();
  }, []);

  // Debounced location search
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (locationSearch.length > 2) {
        searchLocation(locationSearch);
      } else {
        setSearchResults([]);
      }
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [locationSearch]);

  // Update markers when issues or filters change
  useEffect(() => {
    const L = (window as any).L;
    if (L && mapInstanceRef.current && issues.length > 0) {
      const filteredIssues = getFilteredIssues();
      addMarkersToMap(L, filteredIssues);
    }
  }, [issues, selectedCategory, selectedSeverity, selectedLocation]);

  const categories = [
    'Road Infrastructure', 'Water Supply', 'Waste Management',
    'Street Lighting', 'Public Safety', 'Environmental',
    'Transportation', 'Healthcare', 'Education', 'Other'
  ];

  const severities = ['low', 'medium', 'high', 'critical'];

  return (
    <div className="min-h-screen pt-24 px-6">
      <div className="container mx-auto">
        <h1 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-green-400 to-blue-400 bg-clip-text text-transparent mb-6">
          {t('viewMap')}
        </h1>
        
        {/* Location Search */}
        <div className="mb-6">
          <GlassCard className="p-4">
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-2">
                <Navigation className="w-5 h-5 text-green-400" />
                <span className="text-sm font-medium text-gray-300">Search Location:</span>
              </div>
              
              <div className="relative">
                <div className="relative">
                  <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={locationSearch}
                    onChange={(e) => setLocationSearch(e.target.value)}
                    placeholder="Search for a location (e.g., Hyderabad, Gachibowli, etc.)"
                    className="w-full bg-gray-800 border border-gray-600 rounded-lg pl-10 pr-10 py-2 text-white placeholder-gray-400 focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400"
                  />
                  {locationSearch && (
                    <button
                      onClick={() => {
                        setLocationSearch('');
                        setSelectedLocation(null);
                        setSearchResults([]);
                      }}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                  {isSearching && (
                    <div className="absolute right-10 top-1/2 -translate-y-1/2">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-400"></div>
                    </div>
                  )}
                </div>
                
                {/* Search Results Dropdown */}
                {searchResults.length > 0 && (
                  <div className="absolute top-full left-0 right-0 mt-1 bg-gray-800 border border-gray-600 rounded-lg shadow-lg z-10 max-h-60 overflow-y-auto">
                    {searchResults.map((result, index) => (
                      <button
                        key={index}
                        onClick={() => navigateToLocation(result)}
                        className="w-full text-left px-4 py-3 hover:bg-gray-700 border-b border-gray-600 last:border-b-0 transition-colors"
                      >
                        <div className="flex items-start gap-2">
                          <MapPin className="w-4 h-4 text-blue-400 mt-0.5 flex-shrink-0" />
                          <div>
                            <div className="text-white text-sm font-medium">
                              {result.name.split(',')[0]}
                            </div>
                            <div className="text-gray-400 text-xs mt-1">
                              {result.name}
                            </div>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
              
              {/* Selected Location Display */}
              {selectedLocation && (
                <div className="flex items-center justify-between bg-blue-500/10 border border-blue-400/30 rounded-lg p-3">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-blue-400" />
                    <span className="text-blue-300 text-sm">
                      Showing issues near: <strong>{selectedLocation.name.split(',')[0]}</strong>
                    </span>
                  </div>
                  <button
                    onClick={() => {
                      setSelectedLocation(null);
                      setLocationSearch('');
                    }}
                    className="text-blue-400 hover:text-blue-300"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </GlassCard>
        </div>
        
        {/* Filter Controls */}
        <div className="mb-6 flex flex-wrap gap-4">
          <GlassCard className="p-4">
            <div className="flex flex-wrap gap-4 items-center">
              <div className="flex items-center gap-2">
                <MapPin className="w-5 h-5 text-blue-400" />
                <span className="text-sm font-medium text-gray-300">Filters:</span>
              </div>
              
              <div className="flex items-center gap-2">
                <label className="text-sm text-gray-400">Category:</label>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="bg-gray-800 border border-gray-600 rounded-lg px-3 py-1 text-sm text-white focus:outline-none focus:border-blue-400"
                >
                  <option value="all">All Categories</option>
                  {categories.map(category => (
                    <option key={category} value={category}>{category}</option>
                  ))}
                </select>
              </div>
              
              <div className="flex items-center gap-2">
                <label className="text-sm text-gray-400">Severity:</label>
                <select
                  value={selectedSeverity}
                  onChange={(e) => setSelectedSeverity(e.target.value)}
                  className="bg-gray-800 border border-gray-600 rounded-lg px-3 py-1 text-sm text-white focus:outline-none focus:border-blue-400"
                >
                  <option value="all">All Severities</option>
                  {severities.map(severity => (
                    <option key={severity} value={severity}>
                      {severity.charAt(0).toUpperCase() + severity.slice(1)}
                    </option>
                  ))}
                </select>
              </div>
              
              <div className="flex items-center gap-4 text-sm text-gray-400">
                <span>Total Issues: {issues.length}</span>
                <span>Filtered: {getFilteredIssues().length}</span>
              </div>
            </div>
          </GlassCard>
        </div>

        {/* Legend */}
        <div className="mb-6">
          <GlassCard className="p-4">
            <div className="flex flex-wrap gap-4 items-center">
              <span className="text-sm font-medium text-gray-300">Legend:</span>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-red-600 border-2 border-white"></div>
                <span className="text-sm text-gray-400">Critical</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-orange-600 border-2 border-white"></div>
                <span className="text-sm text-gray-400">High</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-amber-600 border-2 border-white"></div>
                <span className="text-sm text-gray-400">Medium</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-green-600 border-2 border-white"></div>
                <span className="text-sm text-gray-400">Low</span>
              </div>
              <div className="flex items-center gap-4 ml-4">
                <div className="flex items-center gap-1">
                  <CheckCircle className="w-4 h-4 text-green-400" />
                  <span className="text-sm text-gray-400">Resolved</span>
                </div>
                <div className="flex items-center gap-1">
                  <Clock className="w-4 h-4 text-yellow-400" />
                  <span className="text-sm text-gray-400">In Progress</span>
                </div>
                <div className="flex items-center gap-1">
                  <AlertTriangle className="w-4 h-4 text-red-400" />
                  <span className="text-sm text-gray-400">Reported</span>
                </div>
              </div>
            </div>
          </GlassCard>
        </div>

        {/* Map */}
        <GlassCard>
          <div className="relative">
            {loading && (
              <div className="absolute inset-0 bg-black/50 backdrop-blur-sm z-10 flex items-center justify-center rounded-xl">
                <div className="text-white text-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-400 mx-auto mb-2"></div>
                  <p>Loading issues...</p>
                </div>
              </div>
            )}
            <div ref={mapRef} className="h-[60vh] rounded-xl overflow-hidden" />
          </div>
        </GlassCard>
      </div>
    </div>
  );
};

export default CityMap;
