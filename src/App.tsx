import { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import Navbar from './components/layout/Navbar';
import Home from './pages/Home';
import Report from './pages/Report';
import Dashboard from './pages/Dashboard';
import Community from './pages/Community';
import Analytics from './pages/Analytics';
import Login from './pages/Login';
import Profile from './pages/Profile';
import AIChat from './pages/AIChat';
import IoTDashboard from './pages/IoTDashboard';
import CityMap from './pages/CityMap';
import StaffDashboard from './pages/StaffDashboard';
import StaffAssignments from './pages/StaffAssignments';
import WardManagement from './pages/WardManagement';
import StaffNotifications from './pages/StaffNotifications';
import SLADashboard from './pages/SLADashboard';
import Leaderboard from './pages/Leaderboard';
import Transparency from './pages/Transparency';
import AnalyticsCenter from './pages/AnalyticsCenter';
import EnhancedAnalytics from './pages/EnhancedAnalytics';
import TrackStatus from './pages/TrackStatus';
import SimpleClusterDashboard from './pages/SimpleClusterDashboard';
import { ParticleBackground } from './components/effects/ParticleBackground';
import { useStore } from './store/useStore';
import ProtectedRoute from './components/auth/ProtectedRoute';
import RoleRoute from './components/auth/RoleRoute';

function App() {
  const { initializeApp } = useStore();
  const theme = useStore((s) => s.theme);

  useEffect(() => {
    // Only initialize if we have potential auth state
    const storedState = localStorage.getItem('sih2025-civic-platform');
    if (storedState) {
      try {
        const parsed = JSON.parse(storedState);
        if (parsed.state?.isAuthenticated) {
          initializeApp();
        }
      } catch {
        // Invalid stored state, skip initialization
      }
    }
  }, [initializeApp]);

  // Apply theme class to document root
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'light') {
      root.classList.remove('dark');
      root.classList.add('light');
    } else {
      root.classList.add('dark');
      root.classList.remove('light');
    }
  }, [theme]);

  return (
    <div className={`min-h-screen overflow-hidden transition-colors duration-300 ${
      theme === 'light' 
        ? 'bg-gradient-to-br from-gray-50 via-white to-gray-100 text-gray-900' 
        : 'bg-gradient-to-br from-dark-900 via-dark-800 to-dark-900 text-white'
    }`}>
      <ParticleBackground />
      <Router>
        <Navbar />
        <main className="relative z-10">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route
              path="/report"
              element={
                <RoleRoute roles={["citizen"]}>
                  <Report />
                </RoleRoute>
              }
            />
            <Route
              path="/dashboard"
              element={
                <RoleRoute roles={["citizen"]}>
                  <Dashboard />
                </RoleRoute>
              }
            />
            <Route
              path="/map"
              element={
                <RoleRoute roles={["citizen"]}>
                  <CityMap />
                </RoleRoute>
              }
            />
            <Route
              path="/community"
              element={
                <RoleRoute roles={["citizen"]}>
                  <Community />
                </RoleRoute>
              }
            />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="/track" element={<TrackStatus />} />
            <Route path="/login" element={<Login />} />
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <Profile />
                </ProtectedRoute>
              }
            />
            {/* Additional SIH2025 routes */}
            <Route
              path="/ai-chat"
              element={
                <RoleRoute roles={["citizen"]}>
                  <AIChat />
                </RoleRoute>
              }
            />
            <Route
              path="/iot-dashboard"
              element={
                <RoleRoute roles={["municipal_staff", "department_head", "super_admin"]}>
                  <IoTDashboard />
                </RoleRoute>
              }
            />
            <Route
              path="/leaderboard"
              element={
                <RoleRoute roles={["citizen"]}>
                  <Leaderboard />
                </RoleRoute>
              }
            />
            <Route path="/transparency" element={<Transparency />} />
            <Route
              path="/staff-dashboard"
              element={
                <RoleRoute roles={["municipal_staff", "department_head", "super_admin"]}>
                  <StaffDashboard />
                </RoleRoute>
              }
            />
            <Route
              path="/analytics-center"
              element={
                <RoleRoute roles={["municipal_staff", "department_head", "super_admin"]}>
                  <EnhancedAnalytics />
                </RoleRoute>
              }
            />
            <Route
              path="/staff-assignments"
              element={
                <RoleRoute roles={["municipal_staff", "department_head", "super_admin"]}>
                  <StaffAssignments />
                </RoleRoute>
              }
            />
            <Route
              path="/cluster-dashboard"
              element={
                <RoleRoute roles={["municipal_staff", "department_head", "super_admin"]}>
                  <SimpleClusterDashboard />
                </RoleRoute>
              }
            />
            <Route
              path="/ward-management"
              element={
                <RoleRoute roles={["municipal_staff", "department_head", "super_admin"]}>
                  <WardManagement />
                </RoleRoute>
              }
            />
            <Route
              path="/staff-notifications"
              element={
                <RoleRoute roles={["municipal_staff", "department_head", "super_admin"]}>
                  <StaffNotifications />
                </RoleRoute>
              }
            />
            <Route
              path="/sla-dashboard"
              element={
                <RoleRoute roles={["municipal_staff", "department_head", "super_admin"]}>
                  <SLADashboard />
                </RoleRoute>
              }
            />
            <Route path="/about" element={<div>About Us - Coming Soon</div>} />
            <Route path="/contact" element={<div>Contact Support - Coming Soon</div>} />
            <Route path="/faq" element={<div>FAQ - Coming Soon</div>} />
            <Route path="/privacy" element={<div>Privacy Policy - Coming Soon</div>} />
            <Route path="/terms" element={<div>Terms of Service - Coming Soon</div>} />
          </Routes>
        </main>
      </Router>
      
      {/* Toast notifications */}
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            background: 'rgba(0, 0, 0, 0.8)',
            color: '#fff',
            border: '1px solid rgba(0, 212, 255, 0.3)',
            backdropFilter: 'blur(10px)',
          },
          success: {
            iconTheme: {
              primary: '#00ff88',
              secondary: '#000',
            },
          },
          error: {
            iconTheme: {
              primary: '#ff6b35',
              secondary: '#000',
            },
          },
        }}
      />
    </div>
  );
}

export default App;