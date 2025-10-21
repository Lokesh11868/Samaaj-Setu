import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { GlassCard } from '../components/ui/GlassCard';
import { MapPin, Gauge } from 'lucide-react';
import { apiFetch } from '../utils/api';
import { useNavigate } from 'react-router-dom';

interface Ward { code: string; name: string }

const WardManagement: React.FC = () => {
  const [wards, setWards] = useState<Ward[]>([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const load = async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ success: boolean; data: { wards: Ward[] } }>(
        '/api/staff/wards'
      );
      setWards(res.data.wards);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  return (
    <div className="min-h-screen pt-24 px-6">
      <div className="container mx-auto max-w-7xl">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h1 className="text-3xl font-bold text-white flex items-center gap-2"><MapPin className="w-6 h-6"/> Ward Management</h1>
          <button onClick={load} className="self-start sm:self-auto text-sm px-3 py-1.5 rounded-lg border border-white/20 hover:bg-white/10 transition-colors">Refresh</button>
        </motion.div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {loading && <GlassCard><div className="p-6 text-gray-400">Loading wards…</div></GlassCard>}
          {!loading && wards.length === 0 && <GlassCard><div className="p-6 text-gray-400">No wards available.</div></GlassCard>}
          {!loading && wards.map(w => (
            <GlassCard key={w.code} hoverable>
              <div className="p-6">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xl font-semibold text-white">{w.name}</h3>
                  <Gauge className="w-5 h-5 text-blue-400"/>
                </div>
                <div className="text-gray-400 text-sm">Code: {w.code}</div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    onClick={() => navigate(`/staff-assignments?ward=${encodeURIComponent(w.code)}`)}
                    className="text-sm px-3 py-1.5 rounded-lg bg-white/10 border border-white/20 hover:bg-white/15"
                  >
                    View Assignments
                  </button>
                  <button
                    onClick={() => navigate(`/staff-dashboard?ward=${encodeURIComponent(w.code)}`)}
                    className="text-sm px-3 py-1.5 rounded-lg bg-white/10 border border-white/20 hover:bg-white/15"
                  >
                    Open Map
                  </button>
                </div>
              </div>
            </GlassCard>
          ))}
        </div>
      </div>
    </div>
  );
};

export default WardManagement;
