import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  Home, 
  Flag, 
  BarChart3, 
  Users, 
  Search, 
  Bot, 
  Trophy, 
  Eye, 
  User, 
  Menu, 
  X, 
  Zap, 
  Activity, 
  ClipboardList, 
  MapPin, 
  Bell, 
  Gauge, 
  TrendingUp, 
  Target 
} from 'lucide-react';
import LanguageSwitcher from '../ui/LanguageSwitcher';
import { useT } from '../../utils/i18n';
import { useUser, useIsAuthenticated } from '../../store/useStore';
import { useStore } from '../../store/useStore';
import { toast } from 'react-hot-toast';

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();
  const t = useT();
  const user = useUser();
  const isAuthenticated = useIsAuthenticated();
  const { logout } = useStore();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logout();
      toast.success(t('logout') || 'Logged out');
      navigate('/login');
    } catch (e) {
      toast.error('Logout failed');
    }
  };

  // Define navigation with role requirements
  const navItems = [
    { path: '/', icon: Home, label: t('home'), roles: 'public' as const },
    { path: '/report', icon: Flag, label: t('reportIssue'), roles: ['citizen'] as const },
    { path: '/dashboard', icon: BarChart3, label: t('dashboard'), roles: ['citizen'] as const },
    { path: '/staff-dashboard', icon: Activity, label: 'Staff', roles: ['municipal_staff', 'department_head', 'super_admin'] as const },
    { path: '/staff-assignments', icon: ClipboardList, label: 'Assignments', roles: ['municipal_staff', 'department_head', 'super_admin'] as const },
    { path: '/cluster-dashboard', icon: Target, label: 'Clusters', roles: ['municipal_staff', 'department_head', 'super_admin'] as const },
    { path: '/ward-management', icon: MapPin, label: 'Wards', roles: ['municipal_staff', 'department_head', 'super_admin'] as const },
    { path: '/staff-notifications', icon: Bell, label: 'Notifications', roles: ['municipal_staff', 'department_head', 'super_admin'] as const },
    { path: '/sla-dashboard', icon: Gauge, label: 'SLA', roles: ['municipal_staff', 'department_head', 'super_admin'] as const },
    { path: '/community', icon: Users, label: t('community'), roles: ['citizen'] as const },
    { path: '/track', icon: Search, label: 'Track Status', roles: ['citizen'] as const },
    { path: '/ai-chat', icon: Bot, label: t('aiChat'), roles: ['citizen'] as const },
    { path: '/iot-dashboard', icon: Activity, label: t('iotDashboard'), roles: ['municipal_staff', 'department_head', 'super_admin'] as const },
    { path: '/leaderboard', icon: Trophy, label: t('leaderboard'), roles: ['citizen'] as const },
    { path: '/transparency', icon: Eye, label: t('transparency'), roles: 'public' as const },
    { path: '/analytics-center', icon: TrendingUp, label: t('analytics'), roles: ['municipal_staff', 'department_head', 'super_admin'] as const },
    { path: '/profile', icon: User, label: t('profile'), roles: 'auth' as const }
  ];

  const canSee = (item: typeof navItems[number]) => {
    if (item.roles === 'public') return true;
    if (item.roles === 'auth') return isAuthenticated;
    // roles is an array of allowed roles
    if (!user) return false;
    return (item.roles as ReadonlyArray<string>).includes(user.role);
  };

  const filteredNavItems = navItems.filter(canSee);

  const isActive = (path: string) => location.pathname === path;

  return (
    <nav className="backdrop-blur-xl border-b fixed w-full z-50 bg-white/10 border-white/20 dark:bg-white/10 dark:border-white/20 light:bg-white/80 light:border-gray-200">
      <div className="container mx-auto px-4 py-3">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <Link to="/" className="flex items-center space-x-2">
            <motion.div
              whileHover={{ scale: 1.1, rotate: 180 }}
              transition={{ duration: 0.3 }}
              className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center"
            >
              <Zap className="w-6 h-6 text-white" />
            </motion.div>
            <span className="text-xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent dark:from-blue-400 dark:to-purple-400 light:text-black">
              Samaaj Setu
            </span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-1">
            {filteredNavItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className="group mx-1"
                >
                  <motion.div
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className={`relative flex flex-col items-center px-3 py-2 rounded-lg transition-all duration-300 ${
                      isActive(item.path)
                        ? 'bg-blue-500/20 text-blue-400'
                        : 'text-gray-300 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    <span className="relative inline-block text-xs font-medium mt-1">
                      {item.label}
                      {isActive(item.path) && (
                        <motion.div
                          layoutId="activeTab"
                          className="absolute -bottom-1 left-0 right-0 h-0.5 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full"
                        />
                      )}
                    </span>
                  </motion.div>
                </Link>
              );
            })}
          </div>

          {/* Language Switcher & Login */}
          <div className="hidden md:flex items-center space-x-3">
            <LanguageSwitcher />
            {!isAuthenticated ? (
              <Link to="/login">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="px-4 py-2 bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg font-semibold hover:from-blue-600 hover:to-purple-700 transition-all text-white"
                >
                  {t('login')}
                </motion.button>
              </Link>
            ) : (
              <div className="flex items-center space-x-2">
                <Link to="/profile">
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className="bg-white/10 px-4 py-1.5 text-sm rounded-lg font-medium transition-all duration-300 shadow-lg whitespace-nowrap"
                  >
                    {user?.name || t('profile')}
                  </motion.button>
                </Link>
                <motion.button
                  onClick={handleLogout}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="px-3 py-1.5 text-sm rounded-lg font-medium transition-all duration-300 shadow-lg whitespace-nowrap border border-white/20 hover:bg-white/10"
                >
                  {t('logout') || 'Logout'}
                </motion.button>
              </div>
            )}
          </div>

          {/* Mobile Menu Button */}
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={() => setIsOpen(!isOpen)}
            className="md:hidden p-2 rounded-lg bg-white/10 backdrop-blur-sm"
          >
            {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </motion.button>
        </div>

        {/* Mobile Navigation */}
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: isOpen ? 1 : 0, height: isOpen ? 'auto' : 0 }}
          className="md:hidden backdrop-blur-xl border-t bg-white/5 border-white/20 dark:bg-white/5 dark:border-white/20 light:bg-white/90 light:border-gray-200"
        >
          <div className="py-4 space-y-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setIsOpen(false)}
                  className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors ${
                    isActive(item.path)
                      ? 'bg-white/20 text-white dark:bg-white/20 dark:text-white light:bg-gray-200 light:text-black'
                      : 'text-gray-300 hover:text-white transition-colors dark:text-gray-300 dark:hover:text-white light:text-black light:hover:text-black'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="font-medium">{item.label}</span>
                </Link>
              );
            })}
            {!isAuthenticated ? (
              <Link
                to="/login"
                onClick={() => setIsOpen(false)}
                className="block mt-4"
              >
                <motion.button className="w-full bg-gradient-to-r from-blue-500 to-purple-600 px-4 py-3 rounded-lg font-semibold">
                  {t('login')}
                </motion.button>
              </Link>
            ) : (
              <div className="space-y-2 mt-4">
                <Link
                  to="/profile"
                  onClick={() => setIsOpen(false)}
                  className="block"
                >
                  <motion.button className="w-full bg-white/10 px-4 py-3 rounded-lg font-semibold">
                    {user?.name || t('profile')}
                  </motion.button>
                </Link>
                <motion.button
                  onClick={() => { setIsOpen(false); handleLogout(); }}
                  className="w-full px-4 py-3 rounded-lg font-semibold border transition-colors border-white/20 hover:bg-white/10 dark:border-white/20 dark:hover:bg-white/10 dark:text-white light:border-gray-300 light:hover:bg-gray-100 light:text-black"
                >
                  {t('logout') || 'Logout'}
                </motion.button>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </nav>
  );
};

export default Navbar;