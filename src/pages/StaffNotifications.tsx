import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { GlassCard } from '../components/ui/GlassCard';
import { Bell, CheckCircle } from 'lucide-react';
import { apiFetch } from '../utils/api';
import { useUser } from '../store/useStore';
import { toast } from 'react-hot-toast';

interface NotificationItem {
  id: string;
  type: string;
  message: string;
  createdAt: string;
}

const StaffNotifications: React.FC = () => {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(false);
  const user = useUser();
  const socketRef = useRef<any>(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ success: boolean; data: { notifications: NotificationItem[] } }>(
        '/api/staff/notifications'
      );
      setItems(res.data.notifications);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  // Socket.IO live updates
  useEffect(() => {
    const io = (window as any).io;
    if (!io) return; // socket script not loaded yet
    // connect
    const socket = io('/', { transports: ['websocket', 'polling'] });
    socketRef.current = socket;
    // Join ward room if available
    if (user?.ward) {
      socket.emit('join-ward', user.ward);
    }
    // Listen to server events and push notification items
    socket.on('issue-updated', (data: any) => {
      setItems(prev => [{ id: `ISS-${Date.now()}`, type: 'assignment', message: `Issue updated: ${data?.issueId || ''}`, createdAt: new Date().toISOString() }, ...prev]);
      toast.success('Issue updated');
    });
    socket.on('iot-device-updated', (data: any) => {
      setItems(prev => [{ id: `IOT-${Date.now()}`, type: 'alert', message: `IoT device updated in ward ${data?.ward || ''}`, createdAt: new Date().toISOString() }, ...prev]);
      toast('IoT device updated', { icon: '🔔' });
    });
    return () => {
      socket.disconnect();
    };
  }, [user?.ward]);

  const markRead = async (id: string) => {
    try {
      await apiFetch(`/api/staff/notifications/${id}/read`, { method: 'POST' });
      setItems(prev => prev.filter(n => n.id !== id));
      toast.success('Notification marked as read');
    } catch (e:any) {
      toast.error(e?.message || 'Failed to mark as read');
    }
  };

  return (
    <div className="min-h-screen pt-24 px-6">
      <div className="container mx-auto max-w-7xl">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-6 flex items-center justify-between">
          <h1 className="text-3xl font-bold text-white flex items-center gap-2"><Bell className="w-6 h-6"/> Staff Notifications</h1>
          <button onClick={load} className="text-sm px-3 py-1.5 rounded-lg border border-white/20 hover:bg-white/10 transition-colors">Refresh</button>
        </motion.div>

        <GlassCard>
          <div className="space-y-3 p-4">
            {loading && <div className="text-gray-400">Loading...</div>}
            {!loading && items.length === 0 && <div className="text-gray-400">No notifications.</div>}
            {!loading && items.map(n => (
              <div key={n.id} className="p-3 rounded-lg bg-white/5 flex items-center justify-between">
                <div>
                  <div className="text-white font-medium">{n.message}</div>
                  <div className="text-xs text-gray-400">{new Date(n.createdAt).toLocaleString()}</div>
                </div>
                <button onClick={() => markRead(n.id)} className="text-xs px-3 py-1.5 rounded-lg bg-white/10 border border-white/20 hover:bg-white/15 flex items-center gap-1">
                  <CheckCircle className="w-4 h-4"/> Mark Read
                </button>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>
    </div>
  );
};

export default StaffNotifications;
