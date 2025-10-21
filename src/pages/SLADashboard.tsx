import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { GlassCard } from '../components/ui/GlassCard';
import { Gauge, Clock, AlertTriangle } from 'lucide-react';
import { apiFetch } from '../utils/api';

interface SLAMetrics {
  avgResponseHours: number;
  avgResolutionHours: number;
  onTimePercentage: number;
  breachesThisWeek: number;
}

const SLADashboard: React.FC = () => {
  const [metrics, setMetrics] = useState<SLAMetrics | null>(null);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ success: boolean; data: { metrics: SLAMetrics } }>(
        '/api/staff/sla'
      );
      setMetrics(res.data.metrics);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  return (
    <div className="min-h-screen pt-24 px-6">
      <div className="container mx-auto max-w-7xl">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-6 flex items-center justify-between">
          <h1 className="text-3xl font-bold text-white flex items-center gap-2"><Gauge className="w-6 h-6"/> SLA Dashboard</h1>
          <button onClick={load} className="text-sm px-3 py-1.5 rounded-lg border border-white/20 hover:bg-white/10 transition-colors">Refresh</button>
        </motion.div>

        <div className="grid md:grid-cols-4 gap-6">
          <GlassCard>
            <div className="p-6">
              <div className="text-gray-400 text-sm mb-1 flex items-center gap-2"><Clock className="w-4 h-4"/> Avg Response (hrs)</div>
              <div className="text-3xl font-bold text-white">{metrics ? metrics.avgResponseHours.toFixed(1) : (loading ? '…' : '--')}</div>
            </div>
          </GlassCard>
          <GlassCard>
            <div className="p-6">
              <div className="text-gray-400 text-sm mb-1 flex items-center gap-2"><Clock className="w-4 h-4"/> Avg Resolution (hrs)</div>
              <div className="text-3xl font-bold text-white">{metrics ? metrics.avgResolutionHours.toFixed(1) : (loading ? '…' : '--')}</div>
            </div>
          </GlassCard>
          <GlassCard>
            <div className="p-6">
              <div className="text-gray-400 text-sm mb-1 flex items-center gap-2"><Gauge className="w-4 h-4"/> On-Time (%)</div>
              <div className="text-3xl font-bold text-white">{metrics ? `${metrics.onTimePercentage}%` : (loading ? '…' : '--')}</div>
            </div>
          </GlassCard>
          <GlassCard>
            <div className="p-6">
              <div className="text-gray-400 text-sm mb-1 flex items-center gap-2"><AlertTriangle className="w-4 h-4"/> Breaches (week)</div>
              <div className="text-3xl font-bold text-white">{metrics ? metrics.breachesThisWeek : (loading ? '…' : '--')}</div>
            </div>
          </GlassCard>
        </div>

        {/* Placeholder for charts (Phase 2: add Recharts) */}
        <div className="mt-8 grid md:grid-cols-2 gap-6">
          <GlassCard>
            <div className="p-6 text-gray-400">Response time trend (chart coming soon)</div>
          </GlassCard>
          <GlassCard>
            <div className="p-6 text-gray-400">Resolution time trend (chart coming soon)</div>
          </GlassCard>
        </div>
      </div>
    </div>
  );
};

export default SLADashboard;
