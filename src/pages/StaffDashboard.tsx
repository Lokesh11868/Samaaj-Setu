import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { GlassCard } from '../components/ui/GlassCard';
import { AlertTriangle, ClipboardList, Activity, Users } from 'lucide-react';

const StaffDashboard: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const wardParam = (searchParams.get('ward') || '').toUpperCase();

  const [quickStats, setQuickStats] = useState([
    { label: 'Open Issues', value: 0, icon: ClipboardList, color: 'from-orange-500 to-red-500' },
    { label: 'Today\'s Assignments', value: 0, icon: Users, color: 'from-blue-500 to-cyan-500' },
    { label: 'Critical Alerts', value: 0, icon: AlertTriangle, color: 'from-pink-500 to-purple-500' },
    { label: 'Active IoT Alerts', value: 0, icon: Activity, color: 'from-green-500 to-emerald-500' },
  ]);
  const [assignments, setAssignments] = useState<Array<{
    id: string;
    title: string;
    priority: 'High' | 'Medium' | 'Low';
    ward: string;
    status: string;
  }>>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        
        // Fetch open issues count
        const issuesRes = await fetch('/api/issues?status=reported&limit=1');
        const issuesData = await issuesRes.json();
        
        // Fetch today's assignments
        const today = new Date().toISOString().split('T')[0];
        const assignmentsRes = await fetch(`/api/issues?limit=3&sortBy=createdAt&sortOrder=desc`);
        const assignmentsData = await assignmentsRes.json();
        
        // Update quick stats
        setQuickStats(prev => [
          { ...prev[0], value: issuesData.data?.pagination?.total || 0 },
          { 
            ...prev[1], 
            value: assignmentsData.data?.issues?.filter((a: any) => 
              new Date(a.createdAt).toISOString().split('T')[0] === today
            ).length || 0 
          },
          ...prev.slice(2)
        ]);

        // Format and set assignments
        const formattedAssignments = (assignmentsData.data?.issues || []).map((issue: any) => ({
          id: issue.issueTicketId || issue._id,
          title: issue.title,
          priority: issue.severity === 'high' ? 'High' : issue.severity === 'medium' ? 'Medium' : 'Low',
          ward: issue.location?.ward || 'N/A',
          status: issue.status.charAt(0).toUpperCase() + issue.status.slice(1).replace('_', ' ')
        }));
        
        setAssignments(formattedAssignments);
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  const getPriorityBadge = (p: string) => {
    switch (p) {
      case 'High': return 'bg-red-500/20 text-red-400';
      case 'Medium': return 'bg-yellow-500/20 text-yellow-400';
      default: return 'bg-blue-500/20 text-blue-400';
    }
  };

  return (
    <div className="min-h-screen pt-24 px-6">
      <div className="container mx-auto max-w-7xl">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <h1 className="text-3xl md:text-4xl font-bold text-white mb-2">Staff Operations Center</h1>
          <p className="text-gray-400">Monitor assignments, ward activity, and IoT alerts</p>
        </motion.div>

        {/* Quick Stats */}
        <div className="grid md:grid-cols-4 gap-6 mb-8">
          {loading ? (
            Array(4).fill(0).map((_, i) => (
              <div key={i} className="w-full h-24 bg-white/5 rounded-xl animate-pulse"></div>
            ))
          ) : quickStats.map((s, i) => {
            const Icon = s.icon;
            return (
              <motion.div key={s.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                <GlassCard hoverable>
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-2xl font-bold text-white">{s.value}</div>
                      <div className="text-gray-400 text-sm">{s.label}</div>
                    </div>
                    <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${s.color} flex items-center justify-center`}>
                      <Icon className="w-6 h-6 text-white" />
                    </div>
                  </div>
                </GlassCard>
              </motion.div>
            );
          })}
          {loading && (
            <div className="space-y-3 w-full">
              {[1, 2, 3].map(i => (
                <div key={i} className="w-full h-16 bg-white/5 rounded-xl animate-pulse"></div>
              ))}
            </div>
          )}
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Assignments */}
          <div className="lg:col-span-2">
            <GlassCard>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold text-white">Assignments</h2>
                <button
                  onClick={() => navigate(wardParam ? `/staff-assignments?ward=${wardParam}` : '/staff-assignments')}
                  className="text-sm px-3 py-1.5 rounded-lg bg-white/10 border border-white/20 hover:bg-white/15 transition-colors"
                >
                  View All
                </button>
              </div>
              <div className="space-y-3">
                {assignments.map(a => (
                  <div key={a.id} className="p-4 bg-white/5 rounded-xl flex items-center justify-between hover:bg-white/10 transition-colors">
                    <div>
                      <div className="font-medium text-white">{a.title}</div>
                      <div className="text-xs text-gray-400">{a.id} • Ward {a.ward}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-xs px-2 py-1 rounded-full ${getPriorityBadge(a.priority)}`}>{a.priority}</span>
                      <span className="text-xs px-2 py-1 rounded-full bg-purple-500/20 text-purple-300">{a.status}</span>
                    </div>
                  </div>
                ))}
              </div>
            </GlassCard>
          </div>

          {/* Ward Map */}
          <WardMap />
        </div>

        {/* Quick Actions */}
        <div className="mt-8">
          <GlassCard>
            <h2 className="text-lg font-semibold text-white mb-4">Quick Actions</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <button
                onClick={() => navigate(wardParam ? `/staff-assignments?ward=${wardParam}` : '/staff-assignments')}
                className="p-3 rounded-xl bg-white/10 border border-white/20 hover:bg-white/15 text-left"
              >
                <div className="font-medium text-white mb-1">Open Assignments</div>
                <div className="text-sm text-gray-400">Review and update task status</div>
              </button>
              <button
                onClick={() => navigate('/ward-management')}
                className="p-3 rounded-xl bg-white/10 border border-white/20 hover:bg-white/15 text-left"
              >
                <div className="font-medium text-white mb-1">Ward Management</div>
                <div className="text-sm text-gray-400">See ward KPIs and navigate</div>
              </button>
              <button
                onClick={() => navigate('/staff-notifications')}
                className="p-3 rounded-xl bg-white/10 border border-white/20 hover:bg-white/15 text-left"
              >
                <div className="font-medium text-white mb-1">Notifications</div>
                <div className="text-sm text-gray-400">Acknowledge recent updates</div>
              </button>
              <button
                onClick={() => navigate('/sla-dashboard')}
                className="p-3 rounded-xl bg-white/10 border border-white/20 hover:bg-white/15 text-left"
              >
                <div className="font-medium text-white mb-1">SLA Dashboard</div>
                <div className="text-sm text-gray-400">Monitor performance & breaches</div>
              </button>
              <button
                onClick={() => navigate('/iot-dashboard')}
                className="p-3 rounded-xl bg-white/10 border border-white/20 hover:bg-white/15 text-left"
              >
                <div className="font-medium text-white mb-1">IoT Dashboard</div>
                <div className="text-sm text-gray-400">Device status and alerts</div>
              </button>
              <button
                onClick={() => navigate('/analytics-center')}
                className="p-3 rounded-xl bg-white/10 border border-white/20 hover:bg-white/15 text-left"
              >
                <div className="font-medium text-white mb-1">Analytics Center</div>
                <div className="text-sm text-gray-400">Trends and insights</div>
              </button>
            </div>
          </GlassCard>
        </div>
      </div>
    </div>
  );
};

export default StaffDashboard;

// --- Ward Map component using Leaflet CDN (global L) ---
const WardMap: React.FC = () => {
  const mapRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<any>(null);
  const [locating, setLocating] = useState(false);
  const [searchParams] = useSearchParams();

  // Mock ward centers around Pune (lat, lng)
  const wardCenters: Record<string, [number, number]> = {
    'W-01': [18.534, 73.856],
    'W-02': [18.528, 73.862],
    'W-03': [18.522, 73.848],
    'W-04': [18.516, 73.858],
    'W-05': [18.514, 73.842],
    'W-06': [18.507, 73.854],
    'W-07': [18.512, 73.868],
    'W-08': [18.526, 73.874],
    'W-09': [18.538, 73.870],
    'W-10': [18.545, 73.860],
    'W-11': [18.531, 73.846],
    'W-12': [18.518, 73.840],
  };

  useEffect(() => {
    if (!mapRef.current) return;
    // Use global Leaflet loaded via CDN in index.html
    const L = (window as any).L;
    if (!L) return;

    if (!mapInstanceRef.current) {
      // Default center (Pune); can be adjusted based on user city later
      mapInstanceRef.current = L.map(mapRef.current).setView([18.5204, 73.8567], 12);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19,
      }).addTo(mapInstanceRef.current);
    }

    return () => {
      // Do not remove map instance to preserve on page unmount/mount cycles
    };
  }, []);

  // Center on ward or specific coordinates from query params, if available
  useEffect(() => {
    const L = (window as any).L;
    if (!L || !mapInstanceRef.current) return;
    const latStr = searchParams.get('lat');
    const lngStr = searchParams.get('lng');
    const label = searchParams.get('label') || '';
    if (latStr && lngStr) {
      const lat = parseFloat(latStr);
      const lng = parseFloat(lngStr);
      if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
        mapInstanceRef.current.setView([lat, lng], 15);
        L.marker([lat, lng]).addTo(mapInstanceRef.current)
          .bindPopup(label || `Lat ${lat.toFixed(5)}, Lng ${lng.toFixed(5)}`).openPopup();
        return;
      }
    }

    const ward = (searchParams.get('ward') || '').toUpperCase();
    const coords = wardCenters[ward];
    if (coords) {
      mapInstanceRef.current.setView(coords, 14);
      L.marker(coords).addTo(mapInstanceRef.current)
        .bindPopup(`Ward ${ward}`).openPopup();
    }
  }, [searchParams]);

  const centerOnMyLocation = () => {
    const L = (window as any).L;
    if (!L || !mapInstanceRef.current) return;
    if (!navigator.geolocation) return;

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        mapInstanceRef.current.setView([latitude, longitude], 14);
        L.marker([latitude, longitude]).addTo(mapInstanceRef.current)
          .bindPopup('You are here').openPopup();
        setLocating(false);
      },
      () => {
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  return (
    <div>
      <GlassCard>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold text-white">Ward Activity</h2>
          <button
            onClick={centerOnMyLocation}
            className={`text-sm px-3 py-1.5 rounded-lg border border-white/20 hover:bg-white/10 transition-colors ${locating ? 'opacity-60 cursor-wait' : ''}`}
            disabled={locating}
          >
            {locating ? 'Locating…' : 'Use My Location'}
          </button>
        </div>
        <div ref={mapRef} className="h-64 rounded-xl overflow-hidden" />
      </GlassCard>
    </div>
  );
};
