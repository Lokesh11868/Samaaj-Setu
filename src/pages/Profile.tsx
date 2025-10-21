import { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  User, 
  Settings, 
  Award, 
  MapPin, 
  Calendar,
  TrendingUp,
  Star,
  Camera,
  Bell,
  Shield,
  Globe,
  Smartphone
} from 'lucide-react';
import { GlassCard } from '../components/ui/GlassCard';
import { useT } from '../utils/i18n';
import { useUser } from '../store/useStore';
import { useStore } from '../store/useStore';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { apiFetch } from '../utils/api';

const Profile = () => {
  const t = useT();
  const [activeTab, setActiveTab] = useState('overview');
  const user = useUser();
  const { logout } = useStore();
  const navigate = useNavigate();
  const setTheme = useStore((s) => s.setTheme);
  const setLanguage = useStore((s) => s.setLanguage);
  const setUser = useStore((s) => s.setUser);

  // Local editable fields
  const [nameInput, setNameInput] = useState(user?.name || '');
  const [emailInput] = useState(user?.email || ''); // read-only in this UI
  const [phoneInput, setPhoneInput] = useState(user?.phone || '');
  const [langInput, setLangInput] = useState(user?.language || 'en');
  const [saving, setSaving] = useState(false);

  // Reusable dark dropdown
  const Dropdown: React.FC<{ label: string; items: { value: string; label: string }[]; value: string; onChange: (v: string)=>void }>=({ label, items, value, onChange }) => {
    const [open, setOpen] = useState(false);
    return (
      <div className="relative inline-block">
        <button
          type="button"
          onClick={() => setOpen(o => !o)}
          className="inline-flex items-center gap-2 bg-white/10 border border-white/20 text-white text-sm px-3 py-2 rounded-lg hover:bg-white/15 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          {label}
          <svg className="w-4 h-4 opacity-80" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 10.94l3.71-3.71a.75.75 0 111.06 1.06l-4.24 4.24a.75.75 0 01-1.06 0L5.21 8.29a.75.75 0 01.02-1.08z" clipRule="evenodd"/></svg>
        </button>
        {open && (
          <div className="absolute z-50 mt-2 w-56 rounded-lg border border-white/20 bg-slate-800/95 backdrop-blur-md shadow-xl">
            {items.map(it => (
              <button
                key={it.value}
                className={`block w-full text-left px-3 py-2 text-sm rounded-lg hover:bg-white/10 ${it.value===value ? 'text-blue-300' : 'text-gray-200'}`}
                onClick={() => { onChange(it.value); setOpen(false); }}
              >
                {it.label}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  };

  const ThemeSelect: React.FC = () => {
    const theme = useStore((s) => s.theme);
    const items = [
      { value: 'dark', label: 'Dark' },
      { value: 'light', label: 'Light' },
    ];
    const current = items.find(i => i.value === theme)?.label || 'Dark';
    return (
      <Dropdown
        label={`Theme: ${current}`}
        items={items}
        value={theme}
        onChange={(v) => setTheme(v as 'dark'|'light')}
      />
    );
  };

  const LanguageSelect: React.FC = () => {
    const items = [
      { value: 'en', label: 'English' },
      { value: 'hi', label: 'Hindi' },
      { value: 'bn', label: 'Bengali' },
      { value: 'te', label: 'Telugu' },
      { value: 'mr', label: 'Marathi' },
      { value: 'ta', label: 'Tamil' },
      { value: 'gu', label: 'Gujarati' },
      { value: 'kn', label: 'Kannada' },
      { value: 'ml', label: 'Malayalam' },
      { value: 'pa', label: 'Punjabi' },
    ];
    const current = items.find(i => i.value === langInput)?.label || 'English';
    return (
      <Dropdown
        label={`Language: ${current}`}
        items={items}
        value={langInput}
        onChange={(v) => { setLangInput(v); setLanguage(v); }}
      />
    );
  };

  const saveProfile = async () => {
    try {
      setSaving(true);
      const payload: any = { name: nameInput, phone: phoneInput, language: langInput };
      const res = await apiFetch<{ success: boolean; message: string; data: { user: any } }>(
        '/api/auth/profile',
        { method: 'PUT', body: JSON.stringify(payload) }
      );
      setUser(res.data.user);
      toast.success(res.message || 'Profile updated');
    } catch (e: any) {
      toast.error(e?.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleShareProfile = () => {
    if (navigator.share) {
      navigator.share({
        title: `${displayName}'s Profile - Samaaj Setu`,
        text: `Check out ${displayName}'s civic contributions on Samaaj Setu`,
        url: window.location.href
      }).catch(() => {
        // Fallback to clipboard
        navigator.clipboard.writeText(window.location.href);
        toast.success('Profile link copied to clipboard');
      });
    } else {
      // Fallback to clipboard
      navigator.clipboard.writeText(window.location.href);
      toast.success('Profile link copied to clipboard');
    }
  };

  const handleQuickAction = (actionLabel: string) => {
    switch (actionLabel) {
      case t('reportNewIssue'):
        navigate('/report');
        break;
      case t('viewMyReports'):
        navigate('/dashboard');
        break;
      case t('joinCommunity'):
        navigate('/community');
        break;
      case t('notificationSettings'):
        setActiveTab('settings');
        // Scroll to notifications section
        setTimeout(() => {
          const notifSection = document.querySelector('[data-section="notifications"]');
          notifSection?.scrollIntoView({ behavior: 'smooth' });
        }, 100);
        break;
      default:
        toast('Feature coming soon!');
    }
  };
  const handleLogout = async () => {
    try {
      await logout();
      toast.success(t('logout') || 'Logged out');
      navigate('/login');
    } catch (e) {
      toast.error('Logout failed');
    }
  };
  const displayName = user?.name || 'User';
  const initials = (user?.name || 'U')
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const userStats = [
    { label: t('issuesReportedLabel'), value: 47, icon: MapPin, color: 'from-blue-500 to-cyan-500' },
    { label: t('communityPointsLabel'), value: 2847, icon: Star, color: 'from-purple-500 to-pink-500' },
    { label: t('issuesResolvedLabel'), value: 34, icon: Award, color: 'from-green-500 to-emerald-500' },
    { label: t('daysActiveLabel'), value: 156, icon: Calendar, color: 'from-orange-500 to-red-500' }
  ];

  const badges = [
    { id: 1, name: 'First Reporter', description: 'Reported your first issue', icon: '🎯', earned: true, date: 'Jan 15, 2024' },
    { id: 2, name: 'Community Helper', description: 'Helped 10+ community members', icon: '🤝', earned: true, date: 'Feb 2, 2024' },
    { id: 3, name: 'Road Warrior', description: 'Reported 20+ road issues', icon: '🛣️', earned: true, date: 'Mar 8, 2024' },
    { id: 4, name: 'Green Guardian', description: 'Environmental issues champion', icon: '🌱', earned: true, date: 'Apr 12, 2024' },
    { id: 5, name: 'Night Owl', description: 'Active reporting after 10 PM', icon: '🦉', earned: false, progress: 60 },
    { id: 6, name: 'Civic Hero', description: '100+ issues reported', icon: '🏆', earned: false, progress: 47 }
  ];

  const recentActivity = [
    { type: 'report', title: 'Pothole reported on MG Road', time: '2 hours ago', status: 'pending' },
    { type: 'comment', title: 'Commented on streetlight issue', time: '5 hours ago', status: 'active' },
    { type: 'vote', title: 'Voted on waste management proposal', time: '1 day ago', status: 'completed' },
    { type: 'volunteer', title: 'Joined cleanup drive in Sector 15', time: '2 days ago', status: 'completed' },
    { type: 'achievement', title: 'Earned "Road Warrior" badge', time: '3 days ago', status: 'achievement' }
  ];

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'report': return '📍';
      case 'comment': return '💬';
      case 'vote': return '🗳️';
      case 'volunteer': return '🤝';
      case 'achievement': return '🏆';
      default: return '📝';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-500/20 text-yellow-400';
      case 'active': return 'bg-blue-500/20 text-blue-400';
      case 'completed': return 'bg-green-500/20 text-green-400';
      case 'achievement': return 'bg-purple-500/20 text-purple-400';
      default: return 'bg-gray-500/20 text-gray-400';
    }
  };

  return (
    <div className="min-h-screen pt-24 px-6">
      <div className="container mx-auto max-w-6xl">
        {/* Profile Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <GlassCard>
            <div className="flex flex-col md:flex-row items-center space-y-6 md:space-y-0 md:space-x-8">
              {/* Profile Picture */}
              <div className="relative">
                <div className="w-32 h-32 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-4xl font-bold text-white">
                  {initials}
                </div>
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  className="absolute -bottom-2 -right-2 w-10 h-10 bg-gradient-to-r from-green-500 to-blue-500 rounded-full flex items-center justify-center shadow-lg"
                >
                  <Camera className="w-5 h-5 text-white" />
                </motion.button>
              </div>

              {/* Profile Info */}
              <div className="text-center md:text-left flex-1">
                <h1 className="text-3xl font-bold text-white dark:text-white light:text-black mb-2">{displayName}</h1>
                <p className="text-gray-300 dark:text-gray-300 light:text-black mb-4">{user?.city ? `${user.city}` : ''}</p>
                
                <div className="flex flex-wrap justify-center md:justify-start gap-4 mb-4">
                  <div className="flex items-center space-x-2 bg-blue-500/20 px-3 py-1 rounded-full">
                    <Star className="w-4 h-4 text-yellow-400" />
                    <span className="text-white dark:text-white light:text-black text-sm">{t('levelLabel')} 8</span>
                  </div>
                  <div className="flex items-center space-x-2 bg-green-500/20 px-3 py-1 rounded-full">
                    <Award className="w-4 h-4 text-green-400" />
                    <span className="text-white dark:text-white light:text-black text-sm">4 {t('badgesLabel')}</span>
                  </div>
                  <div className="flex items-center space-x-2 bg-purple-500/20 px-3 py-1 rounded-full">
                    <TrendingUp className="w-4 h-4 text-purple-400" />
                    <span className="text-white dark:text-white light:text-black text-sm">{t('topUserLabel')}</span>
                  </div>
                </div>

                <p className="text-gray-400 dark:text-gray-400 light:text-black text-sm leading-relaxed">
                  Active community member passionate about improving civic infrastructure. 
                  Specializing in road safety and environmental issues.
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col space-y-3">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setActiveTab('settings')}
                  className="bg-gradient-to-r from-blue-500 to-purple-600 px-6 py-3 rounded-xl font-semibold text-white"
                >
                  {t('editProfile')}
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={handleShareProfile}
                  className="border border-white/20 px-6 py-3 rounded-xl font-semibold hover:bg-white/10 transition-colors text-white dark:text-white light:text-black"
                >
                  {t('shareProfile')}
                </motion.button>
                <motion.button
                  onClick={handleLogout}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="px-6 py-3 rounded-xl font-semibold border border-white/20 hover:bg-white/10 transition-colors"
                >
                  {t('logout') || 'Logout'}
                </motion.button>
              </div>
            </div>
          </GlassCard>
        </motion.div>

        {/* Stats Grid */}
        <div className="grid md:grid-cols-4 gap-6 mb-8">
          {userStats.map((stat, index) => {
            const Icon = stat.icon;
            return (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 50 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <GlassCard hoverable>
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-2xl font-bold text-white dark:text-white light:text-black mb-1">
                        {stat.value}
                      </div>
                      <div className="text-gray-400 dark:text-gray-400 light:text-black text-sm">{stat.label}</div>
                    </div>
                    <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${stat.color} flex items-center justify-center`}>
                      <Icon className="w-6 h-6 text-white" />
                    </div>
                  </div>
                </GlassCard>
              </motion.div>
            );
          })}
        </div>

        {/* Tab Navigation */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="flex space-x-1 bg-white/5 p-1 rounded-xl mb-8 overflow-x-auto"
        >
          {[
            { id: 'overview', label: t('profileTabOverview'), icon: User },
            { id: 'badges', label: t('profileTabAchievements'), icon: Award },
            { id: 'activity', label: t('profileTabActivity'), icon: TrendingUp },
            { id: 'settings', label: t('profileTabSettings'), icon: Settings }
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <motion.button
                key={tab.id}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center space-x-2 py-3 px-4 rounded-lg font-medium transition-all whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'bg-blue-500/20 text-blue-400'
                    : 'text-gray-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{tab.label}</span>
              </motion.button>
            );
          })}
        </motion.div>

        {/* Tab Content */}
        <div className="grid lg:grid-cols-3 gap-8">
          {activeTab === 'overview' && (
            <>
              {/* Progress Overview */}
              <div className="lg:col-span-2">
                <motion.div
                  initial={{ opacity: 0, y: 50 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  <GlassCard>
                    <h3 className="text-xl font-semibold text-white dark:text-white light:text-black mb-6">{t('progressOverview')}</h3>
                    
                    <div className="space-y-6">
                      {[
                        { title: t('profileCommunityImpact'), current: 2847, target: 5000, color: 'from-purple-500 to-pink-500' },
                        { title: t('profileIssueResolutionRate'), current: 72, target: 100, color: 'from-green-500 to-blue-500' },
                        { title: t('profileMonthlyActivity'), current: 18, target: 25, color: 'from-orange-500 to-yellow-500' }
                      ].map((progress, index) => (
                        <div key={progress.title}>
                          <div className="flex justify-between mb-2">
                            <span className="text-white dark:text-white light:text-black font-medium">{progress.title}</span>
                            <span className="text-gray-400 dark:text-gray-400 light:text-black text-sm">
                              {progress.current}/{progress.target}
                            </span>
                          </div>
                          <div className="w-full bg-gray-700 rounded-full h-3">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${(progress.current / progress.target) * 100}%` }}
                              className={`h-3 bg-gradient-to-r ${progress.color} rounded-full`}
                              transition={{ duration: 1.5, delay: index * 0.2 }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </GlassCard>
                </motion.div>
              </div>

              {/* Quick Actions */}
              <motion.div
                initial={{ opacity: 0, x: 50 }}
                animate={{ opacity: 1, x: 0 }}
              >
                <GlassCard>
                  <h3 className="text-lg font-semibold text-white dark:text-white light:text-black mb-4">{t('quickActionsTitleProfile')}</h3>
                  <div className="space-y-3">
                    {[
                      { label: t('reportNewIssue'), color: 'from-red-500 to-orange-500', icon: MapPin },
                      { label: t('viewMyReports'), color: 'from-blue-500 to-cyan-500', icon: User },
                      { label: t('joinCommunity'), color: 'from-green-500 to-teal-500', icon: Globe },
                      { label: t('notificationSettings'), color: 'from-purple-500 to-pink-500', icon: Bell }
                    ].map((action) => {
                      const Icon = action.icon;
                      return (
                        <motion.button
                          key={action.label}
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => handleQuickAction(action.label)}
                          className={`w-full bg-gradient-to-r ${action.color} p-3 rounded-xl flex items-center space-x-3 font-medium text-white`}
                        >
                          <Icon className="w-5 h-5" />
                          <span>{action.label}</span>
                        </motion.button>
                      );
                    })}
                  </div>
                </GlassCard>
              </motion.div>
            </>
          )}

          {activeTab === 'badges' && (
            <div className="lg:col-span-3">
              <motion.div
                initial={{ opacity: 0, y: 50 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <GlassCard>
                  <h3 className="text-xl font-semibold text-white dark:text-white light:text-black mb-6">{t('achievementsBadges')}</h3>
                  
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {badges.map((badge, index) => (
                      <motion.div
                        key={badge.id}
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: index * 0.1 }}
                        className={`p-6 rounded-xl border ${
                          badge.earned 
                            ? 'border-yellow-500/50 bg-yellow-500/10' 
                            : 'border-gray-500/50 bg-gray-500/10'
                        }`}
                      >
                        <div className="text-center">
                          <div className={`text-4xl mb-3 ${badge.earned ? '' : 'grayscale opacity-50'}`}>
                            {badge.icon}
                          </div>
                          <h4 className={`font-semibold mb-2 ${
                            badge.earned ? 'text-white dark:text-white light:text-black' : 'text-gray-400 dark:text-gray-400 light:text-black'
                          }`}>
                            {badge.name}
                          </h4>
                          <p className="text-gray-400 dark:text-gray-400 light:text-black text-sm mb-3">
                            {badge.description}
                          </p>
                          
                          {badge.earned ? (
                            <div className="text-xs text-yellow-400 bg-yellow-500/20 px-2 py-1 rounded-full">
                              {t('earnedOn')} {badge.date}
                            </div>
                          ) : (
                            <div className="space-y-2">
                              <div className="text-xs text-gray-400 dark:text-gray-400 light:text-black">
                                {badge.progress}% {t('percentCompleteSuffix')}
                              </div>
                              <div className="w-full bg-gray-700 rounded-full h-2">
                                <div
                                  className="bg-gradient-to-r from-blue-500 to-purple-500 h-2 rounded-full"
                                  style={{ width: `${badge.progress}%` }}
                                />
                              </div>
                            </div>
                          )}
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </GlassCard>
              </motion.div>
            </div>
          )}

          {activeTab === 'activity' && (
            <div className="lg:col-span-3">
              <motion.div
                initial={{ opacity: 0, y: 50 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <GlassCard>
                  <h3 className="text-xl font-semibold text-white dark:text-white light:text-black mb-6">{t('recentActivityTitle')}</h3>
                  
                  <div className="space-y-4">
                    {recentActivity.map((activity, index) => (
                      <motion.div
                        key={index}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.1 }}
                        className="flex items-center space-x-4 p-4 bg-white/5 rounded-xl hover:bg-white/10 transition-colors"
                      >
                        <div className="text-2xl">{getActivityIcon(activity.type)}</div>
                        <div className="flex-1">
                          <h4 className="font-medium text-white dark:text-white light:text-black">{activity.title}</h4>
                          <p className="text-sm text-gray-400 dark:text-gray-400 light:text-black">{activity.time}</p>
                        </div>
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(activity.status)}`}>
                          {activity.status}
                        </span>
                      </motion.div>
                    ))}
                  </div>
                </GlassCard>
              </motion.div>
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="lg:col-span-3">
              <motion.div
                initial={{ opacity: 0, y: 50 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <GlassCard>
                  <h3 className="text-xl font-semibold text-white dark:text-white light:text-black mb-6">{t('accountSettings')}</h3>
                  
                  <div className="grid md:grid-cols-2 gap-8">
                    <div className="space-y-6">
                      <div>
                        <h4 className="font-semibold text-white mb-4 flex items-center space-x-2">
                          <User className="w-5 h-5" />
                          <span>{t('personalInformation')}</span>
                        </h4>
                        <div className="space-y-4">
                          <div>
                            <label className="block text-sm text-gray-400 dark:text-gray-400 light:text-black mb-1">Full Name</label>
                            <input
                              type="text"
                              value={nameInput}
                              onChange={(e)=> setNameInput(e.target.value)}
                              className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-blue-500"
                            />
                          </div>
                          <div>
                            <label className="block text-sm text-gray-400 dark:text-gray-400 light:text-black mb-1">Email</label>
                            <input
                              type="email"
                              value={emailInput}
                              readOnly
                              className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-blue-500 opacity-70 cursor-not-allowed dark:bg-white/10 dark:border-white/20 dark:text-white light:bg-gray-100 light:border-gray-300 light:text-black"
                            />
                          </div>
                          <div>
                            <label className="block text-sm text-gray-400 dark:text-gray-400 light:text-black mb-1">Phone</label>
                            <input
                              type="tel"
                              value={phoneInput}
                              onChange={(e)=> setPhoneInput(e.target.value)}
                              className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-blue-500 dark:bg-white/10 dark:border-white/20 dark:text-white light:bg-white light:border-gray-300 light:text-black"
                            />
                          </div>
                        </div>
                      </div>

                      <div>
                        <h4 className="font-semibold text-white mb-4 flex items-center space-x-2" data-section="notifications">
                          <Bell className="w-5 h-5" />
                          <span>{t('notificationsTitle')}</span>
                        </h4>
                        <div className="space-y-3">
                          {[
                            t('notifIssueUpdates'),
                            t('notifUrgentSMS'),
                            t('notifCommunityActivity'),
                            t('notifWeeklySummary')
                          ].map((setting) => (
                            <label key={setting} className="flex items-center space-x-3">
                              <input
                                type="checkbox"
                                defaultChecked
                                className="rounded bg-white/10 border-white/20 text-blue-500 focus:ring-blue-500"
                              />
                              <span className="text-gray-300 dark:text-gray-300 light:text-black text-sm">{setting}</span>
                            </label>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-6">
                      <div>
                        <h4 className="font-semibold text-white mb-4 flex items-center space-x-2">
                          <Shield className="w-5 h-5" />
                          <span>{t('privacySecurity')}</span>
                        </h4>
                        <div className="space-y-3">
                          {[
                            { label: t('privacyMakeProfilePublic'), checked: true },
                            { label: t('privacyShowLocation'), checked: true },
                            { label: t('privacyAllowMessages'), checked: true },
                            { label: t('privacyTwoFactor'), checked: false }
                          ].map((setting) => (
                            <label key={setting.label} className="flex items-center space-x-3">
                              <input
                                type="checkbox"
                                defaultChecked={setting.checked}
                                className="rounded bg-white/10 border-white/20 text-blue-500 focus:ring-blue-500"
                              />
                              <span className="text-gray-300 dark:text-gray-300 light:text-black text-sm">{setting.label}</span>
                            </label>
                          ))}
                        </div>
                      </div>

                      <div>
                        <h4 className="font-semibold text-white mb-4 flex items-center space-x-2">
                          <Smartphone className="w-5 h-5" />
                          <span>{t('appPreferences')}</span>
                        </h4>
                        <div className="space-y-4">
                          <div className="flex items-center justify-between">
                            <label className="block text-sm text-gray-400 dark:text-gray-400 light:text-black mb-1">{t('languageLabel')}</label>
                            <LanguageSelect/>
                          </div>
                          <div className="flex items-center justify-between">
                            <label className="block text-sm text-gray-400 dark:text-gray-400 light:text-black mb-1">{t('themeLabel')}</label>
                            <ThemeSelect/>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end space-x-4 mt-8 pt-6 border-t border-white/10">
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      className="px-6 py-2 border border-white/20 rounded-lg text-gray-300 hover:bg-white/10 transition-colors dark:border-white/20 dark:text-gray-300 dark:hover:bg-white/10 light:border-gray-300 light:text-black light:hover:bg-gray-100"
                    >
                      {t('cancel')}
                    </motion.button>
                    <motion.button
                      whileHover={{ scale: saving ? 1 : 1.05 }}
                      whileTap={{ scale: saving ? 1 : 0.95 }}
                      disabled={saving}
                      onClick={saveProfile}
                      className={`px-6 py-2 bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg font-semibold ${saving ? 'opacity-60 cursor-not-allowed' : ''}`}
                    >
                      {saving ? 'Saving…' : t('saveChanges')}
                    </motion.button>
                  </div>
                </GlassCard>
              </motion.div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Profile;