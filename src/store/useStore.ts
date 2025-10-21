import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { apiFetch } from '../utils/api';

// Types
export interface User {
  id: string;
  name: string;
  email: string;
  role: 'citizen' | 'municipal_staff' | 'department_head' | 'super_admin';
  avatar?: string;
  points: number;
  level: number;
  badges: string[];
  ward?: string;
  city: string;
  phone?: string;
  language?: string;
  department?: string;
  isVerified: boolean;
  createdAt: Date;
}

export interface Issue {
  id: string;
  title: string;
  description: string;
  category: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  status: 'reported' | 'assigned' | 'in_progress' | 'resolved' | 'closed';
  location: {
    lat: number;
    lng: number;
    address: string;
    ward: string;
  };
  images: string[];
  reporterId: string;
  assignedTo?: string;
  department?: string;
  votes: number;
  comments: Comment[];
  aiAnalysis?: {
    category: string;
    confidence: number;
    suggestedActions: string[];
  };
  createdAt: Date;
  updatedAt: Date;
  resolvedAt?: Date;
}

export interface Comment {
  id: string;
  issueId: string;
  userId: string;
  content: string;
  isOfficial: boolean;
  createdAt: Date;
}

export interface IoTDevice {
  id: string;
  name: string;
  type: 'smart_bin' | 'street_light' | 'air_quality' | 'traffic_monitor' | 'water_quality' | 'noise_meter';
  location: {
    lat: number;
    lng: number;
  };
  status: 'online' | 'offline' | 'maintenance';
  data: Record<string, any>;
  lastUpdate: Date;
}

export interface Analytics {
  totalIssues: number;
  resolvedIssues: number;
  averageResolutionTime: number;
  citizenSatisfaction: number;
  departmentPerformance: Record<string, number>;
  wardPerformance: Record<string, number>;
  monthlyTrends: Array<{
    month: string;
    issues: number;
    resolved: number;
  }>;
}

// Store interface
interface AppState {
  // User state
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  
  // Issues state
  issues: Issue[];
  currentIssue: Issue | null;
  
  // IoT state
  iotDevices: IoTDevice[];
  
  // Analytics state
  analytics: Analytics | null;
  
  // UI state
  theme: 'dark' | 'light';
  language: string;
  sidebarOpen: boolean;
  
  // Actions
  setUser: (user: User | null) => void;
  setAuthenticated: (isAuthenticated: boolean) => void;
  setLoading: (isLoading: boolean) => void;
  // Auth actions
  login: (email: string, password: string) => Promise<void>;
  register: (payload: {
    name: string;
    email: string;
    phone: string;
    password: string;
    ward: string;
    city: string;
    state: string;
    pincode: string;
    role: 'citizen' | 'municipal_staff' | 'department_head';
    department?: string;
  }) => Promise<void>;
  logout: () => Promise<void>;
  loadCurrentUser: () => Promise<void>;
  
  // Issue actions
  addIssue: (issue: Issue) => void;
  updateIssue: (id: string, updates: Partial<Issue>) => void;
  setCurrentIssue: (issue: Issue | null) => void;
  
  // IoT actions
  updateIoTDevice: (id: string, data: Partial<IoTDevice>) => void;
  
  // Analytics actions
  setAnalytics: (analytics: Analytics) => void;
  
  // UI actions
  setTheme: (theme: 'dark' | 'light') => void;
  setLanguage: (language: string) => void;
  setSidebarOpen: (open: boolean) => void;
  
  // App initialization
  initializeApp: () => void;
  
  // Utility actions
  addPoints: (points: number) => void;
  addBadge: (badge: string) => void;
  voteOnIssue: (issueId: string, vote: 'up' | 'down') => void;
}

// Initial state
const initialState = {
  user: null,
  isAuthenticated: false,
  isLoading: false,
  issues: [],
  currentIssue: null,
  iotDevices: [],
  analytics: null,
  theme: 'dark' as const,
  language: 'en',
  sidebarOpen: false,
};

// Create store
export const useStore = create<AppState>()(
  persist(
    (set, get) => ({
      ...initialState,
      
      // User actions
      setUser: (user) => set({ user, isAuthenticated: !!user }),
      setAuthenticated: (isAuthenticated) => set({ isAuthenticated }),
      setLoading: (isLoading) => set({ isLoading }),

      // Auth actions
      login: async (email, password) => {
        set({ isLoading: true });
        try {
          const res = await apiFetch<{ success: boolean; data: { user: User } }>(
            '/api/auth/login',
            {
              method: 'POST',
              body: JSON.stringify({ email, password }),
            }
          );
          set({ user: res.data.user, isAuthenticated: true, isLoading: false });
        } catch (err) {
          set({ isLoading: false, user: null, isAuthenticated: false });
          throw err;
        }
      },

      register: async (payload) => {
        set({ isLoading: true });
        try {
          console.log('Sending registration request:', payload);
          const res = await apiFetch<{ success: boolean; data: { user: User } }>(
            '/api/auth/register',
            {
              method: 'POST',
              body: JSON.stringify(payload),
            }
          );
          console.log('Registration response:', res);
          set({ user: res.data.user, isAuthenticated: true, isLoading: false });
        } catch (err) {
          console.error('Registration store error:', err);
          set({ isLoading: false, user: null, isAuthenticated: false });
          throw err;
        }
      },

      logout: async () => {
        try {
          await apiFetch('/api/auth/logout', { method: 'POST' });
        } catch {}
        set({ user: null, isAuthenticated: false });
      },

      loadCurrentUser: async () => {
        // Check if we have any stored authentication state first
        const storedState = localStorage.getItem('sih2025-civic-platform');
        if (!storedState) {
          set({ user: null, isAuthenticated: false });
          return;
        }

        try {
          const parsed = JSON.parse(storedState);
          if (!parsed.state?.isAuthenticated) {
            set({ user: null, isAuthenticated: false });
            return;
          }
        } catch {
          set({ user: null, isAuthenticated: false });
          return;
        }

        try {
          const res = await apiFetch<{ success: boolean; data: { user: User } }>(
            '/api/auth/me'
          );
          set({ user: res.data.user, isAuthenticated: true });
        } catch (error) {
          // Clear stored auth state if API call fails
          set({ user: null, isAuthenticated: false });
        }
      },
      
      // Issue actions
      addIssue: (issue) => set((state) => ({ 
        issues: [issue, ...state.issues] 
      })),
      
      updateIssue: (id, updates) => set((state) => ({
        issues: state.issues.map(issue => 
          issue.id === id ? { ...issue, ...updates, updatedAt: new Date() } : issue
        ),
        currentIssue: state.currentIssue?.id === id 
          ? { ...state.currentIssue, ...updates, updatedAt: new Date() }
          : state.currentIssue
      })),
      
      setCurrentIssue: (issue) => set({ currentIssue: issue }),
      
      // IoT actions
      updateIoTDevice: (id, data) => set((state) => ({
        iotDevices: state.iotDevices.map(device =>
          device.id === id ? { ...device, ...data, lastUpdate: new Date() } : device
        )
      })),
      
      // Analytics actions
      setAnalytics: (analytics) => set({ analytics }),
      
      // UI actions
      setTheme: (theme) => set({ theme }),
      setLanguage: (language) => set({ language }),
      setSidebarOpen: (open) => set({ sidebarOpen: open }),
      
      // App initialization
      initializeApp: async () => {
        set({ isLoading: true });
        try {
          await (get() as any).loadCurrentUser();
        } catch (error) {
          // Silently handle initialization errors
          console.debug('App initialization auth check failed:', error);
        } finally {
          set({ isLoading: false });
        }
      },
      
      // Utility actions
      addPoints: (points) => set((state) => {
        if (!state.user) return state;
        const newPoints = state.user.points + points;
        const newLevel = Math.floor(newPoints / 100) + 1;
        
        return {
          user: {
            ...state.user,
            points: newPoints,
            level: newLevel
          }
        };
      }),
      
      addBadge: (badge) => set((state) => {
        if (!state.user || state.user.badges.includes(badge)) return state;
        
        return {
          user: {
            ...state.user,
            badges: [...state.user.badges, badge]
          }
        };
      }),
      
      voteOnIssue: (issueId, vote) => set((state) => ({
        issues: state.issues.map(issue =>
          issue.id === issueId 
            ? { ...issue, votes: issue.votes + (vote === 'up' ? 1 : -1) }
            : issue
        )
      })),
    }),
    {
      name: 'sih2025-civic-platform',
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated,
        theme: state.theme,
        language: state.language,
      }),
    }
  )
);

// Selectors
export const useUser = () => useStore((state) => state.user);
export const useIsAuthenticated = () => useStore((state) => state.isAuthenticated);
export const useIssues = () => useStore((state) => state.issues);
export const useCurrentIssue = () => useStore((state) => state.currentIssue);
export const useIoTDevices = () => useStore((state) => state.iotDevices);
export const useAnalytics = () => useStore((state) => state.analytics);
export const useUI = () => useStore((state) => ({
  theme: state.theme,
  language: state.language,
  sidebarOpen: state.sidebarOpen,
  setTheme: state.setTheme,
  setLanguage: state.setLanguage,
  setSidebarOpen: state.setSidebarOpen,
}));
