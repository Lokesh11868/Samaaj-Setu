import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Trophy, 
  Medal, 
  Award, 
  Star, 
  TrendingUp, 
  Users, 
  Target, 
  Zap,
  Crown,
  Flame,
  Shield,
  Heart,
  MapPin,
  Calendar,
  ChevronUp,
  ChevronDown
} from 'lucide-react';
import { useStore } from '../../store/useStore';

interface LeaderboardEntry {
  id: string;
  name: string;
  avatar?: string;
  points: number;
  level: number;
  badges: string[];
  issuesReported: number;
  issuesResolved: number;
  volunteerHours: number;
  ward: string;
  city: string;
  rank: number;
  change: 'up' | 'down' | 'same';
  changeAmount: number;
}

interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  points: number;
}

const Leaderboard: React.FC = () => {
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [badges, setBadges] = useState<Badge[]>([]);
  const [selectedPeriod, setSelectedPeriod] = useState<'daily' | 'weekly' | 'monthly' | 'all'>('weekly');
  const [selectedCategory, setSelectedCategory] = useState<'overall' | 'reports' | 'volunteer' | 'ward'>('overall');
  const [isLoading, setIsLoading] = useState(true);
  const { user } = useStore();

  const mockBadges: Badge[] = [
    {
      id: '1',
      name: 'Civic Hero',
      description: 'Reported 100+ civic issues',
      icon: '🦸',
      color: 'from-yellow-500 to-orange-500',
      rarity: 'legendary',
      points: 1000
    },
    {
      id: '2',
      name: 'Top Reporter',
      description: 'Monthly top 10 reporter',
      icon: '📊',
      color: 'from-blue-500 to-purple-500',
      rarity: 'epic',
      points: 500
    },
    {
      id: '3',
      name: 'Community Champion',
      description: '50+ volunteer hours',
      icon: '🤝',
      color: 'from-green-500 to-teal-500',
      rarity: 'epic',
      points: 500
    },
    {
      id: '4',
      name: 'Ward Winner',
      description: 'Most active in your ward',
      icon: '🏆',
      color: 'from-purple-500 to-pink-500',
      rarity: 'rare',
      points: 300
    },
    {
      id: '5',
      name: 'Green Warrior',
      description: 'Environmental issue focus',
      icon: '🌱',
      color: 'from-green-400 to-emerald-500',
      rarity: 'rare',
      points: 250
    },
    {
      id: '6',
      name: 'First Report',
      description: 'Submitted your first issue',
      icon: '🎯',
      color: 'from-gray-400 to-gray-600',
      rarity: 'common',
      points: 50
    },
    {
      id: '7',
      name: 'Streak Master',
      description: '7 days reporting streak',
      icon: '🔥',
      color: 'from-red-500 to-orange-500',
      rarity: 'rare',
      points: 200
    },
    {
      id: '8',
      name: 'Photo Pro',
      description: 'Uploaded 50+ issue photos',
      icon: '📸',
      color: 'from-indigo-500 to-blue-500',
      rarity: 'rare',
      points: 200
    }
  ];

  const mockLeaderboard: LeaderboardEntry[] = [
    {
      id: '1',
      name: 'Rajesh Kumar',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop&crop=face',
      points: 15420,
      level: 15,
      badges: ['Civic Hero', 'Top Reporter', 'Community Champion'],
      issuesReported: 127,
      issuesResolved: 89,
      volunteerHours: 45,
      ward: 'Ward 12',
      city: 'Gurgaon',
      rank: 1,
      change: 'up',
      changeAmount: 2
    },
    {
      id: '2',
      name: 'Priya Sharma',
      avatar: 'https://images.unsplash.com/photo-1494790108755-2616b612b786?w=100&h=100&fit=crop&crop=face',
      points: 12850,
      level: 13,
      badges: ['Top Reporter', 'Ward Winner', 'Green Warrior'],
      issuesReported: 98,
      issuesResolved: 72,
      volunteerHours: 38,
      ward: 'Ward 8',
      city: 'Gurgaon',
      rank: 2,
      change: 'down',
      changeAmount: 1
    },
    {
      id: '3',
      name: 'Amit Singh',
      avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&h=100&fit=crop&crop=face',
      points: 11200,
      level: 12,
      badges: ['Community Champion', 'Streak Master'],
      issuesReported: 85,
      issuesResolved: 63,
      volunteerHours: 52,
      ward: 'Ward 15',
      city: 'Gurgaon',
      rank: 3,
      change: 'up',
      changeAmount: 3
    },
    {
      id: '4',
      name: 'Sneha Patel',
      avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=100&h=100&fit=crop&crop=face',
      points: 9850,
      level: 10,
      badges: ['Ward Winner', 'Photo Pro'],
      issuesReported: 76,
      issuesResolved: 58,
      volunteerHours: 28,
      ward: 'Ward 5',
      city: 'Gurgaon',
      rank: 4,
      change: 'same',
      changeAmount: 0
    },
    {
      id: '5',
      name: 'Vikram Reddy',
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&h=100&fit=crop&crop=face',
      points: 8750,
      level: 9,
      badges: ['Green Warrior', 'Streak Master'],
      issuesReported: 68,
      issuesResolved: 51,
      volunteerHours: 35,
      ward: 'Ward 20',
      city: 'Gurgaon',
      rank: 5,
      change: 'up',
      changeAmount: 1
    }
  ];

  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      await new Promise(resolve => setTimeout(resolve, 1000));
      setLeaderboard(mockLeaderboard);
      setBadges(mockBadges);
      setIsLoading(false);
    };

    loadData();
  }, [selectedPeriod, selectedCategory]);

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1: return <Crown className="w-6 h-6 text-yellow-400" />;
      case 2: return <Medal className="w-6 h-6 text-gray-400" />;
      case 3: return <Award className="w-6 h-6 text-orange-400" />;
      default: return <span className="text-lg font-bold text-gray-400">#{rank}</span>;
    }
  };

  const getBadgeIcon = (badgeName: string) => {
    const badge = badges.find(b => b.name === badgeName);
    return badge ? badge.icon : '🏆';
  };

  const getBadgeColor = (badgeName: string) => {
    const badge = badges.find(b => b.name === badgeName);
    return badge ? badge.color : 'from-gray-500 to-gray-600';
  };

  const getRarityColor = (rarity: string) => {
    switch (rarity) {
      case 'legendary': return 'border-yellow-500/50 bg-yellow-500/10';
      case 'epic': return 'border-purple-500/50 bg-purple-500/10';
      case 'rare': return 'border-blue-500/50 bg-blue-500/10';
      case 'common': return 'border-gray-500/50 bg-gray-500/10';
      default: return 'border-gray-500/50 bg-gray-500/10';
    }
  };

  const getChangeIcon = (change: string) => {
    switch (change) {
      case 'up': return <ChevronUp className="w-4 h-4 text-green-400" />;
      case 'down': return <ChevronDown className="w-4 h-4 text-red-400" />;
      default: return <span className="w-4 h-4 text-gray-400">—</span>;
    }
  };

  const getChangeColor = (change: string) => {
    switch (change) {
      case 'up': return 'text-green-400';
      case 'down': return 'text-red-400';
      default: return 'text-gray-400';
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-400">Loading leaderboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">Leaderboard</h2>
          <p className="text-gray-400">Top contributors making a difference in their communities</p>
        </div>
        
        <div className="flex items-center space-x-4">
          <select
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value as any)}
            className="bg-dark-700 border border-white/20 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-primary-500"
          >
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
            <option value="all">All Time</option>
          </select>
          
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value as any)}
            className="bg-dark-700 border border-white/20 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-primary-500"
          >
            <option value="overall">Overall</option>
            <option value="reports">Issue Reports</option>
            <option value="volunteer">Volunteer Hours</option>
            <option value="ward">Ward Champions</option>
          </select>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="glass-card text-center">
          <div className="w-12 h-12 bg-gradient-to-r from-yellow-500 to-orange-500 rounded-full flex items-center justify-center mx-auto mb-3">
            <Trophy className="w-6 h-6 text-white" />
          </div>
          <h3 className="text-2xl font-bold text-white">{leaderboard.length}</h3>
          <p className="text-gray-400 text-sm">Active Contributors</p>
        </div>
        
        <div className="glass-card text-center">
          <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center mx-auto mb-3">
            <Target className="w-6 h-6 text-white" />
          </div>
          <h3 className="text-2xl font-bold text-white">
            {leaderboard.reduce((sum, user) => sum + user.issuesReported, 0)}
          </h3>
          <p className="text-gray-400 text-sm">Issues Reported</p>
        </div>
        
        <div className="glass-card text-center">
          <div className="w-12 h-12 bg-gradient-to-r from-green-500 to-teal-500 rounded-full flex items-center justify-center mx-auto mb-3">
            <Users className="w-6 h-6 text-white" />
          </div>
          <h3 className="text-2xl font-bold text-white">
            {leaderboard.reduce((sum, user) => sum + user.volunteerHours, 0)}
          </h3>
          <p className="text-gray-400 text-sm">Volunteer Hours</p>
        </div>
        
        <div className="glass-card text-center">
          <div className="w-12 h-12 bg-gradient-to-r from-red-500 to-pink-500 rounded-full flex items-center justify-center mx-auto mb-3">
            <Flame className="w-6 h-6 text-white" />
          </div>
          <h3 className="text-2xl font-bold text-white">
            {leaderboard.reduce((sum, user) => sum + user.points, 0).toLocaleString()}
          </h3>
          <p className="text-gray-400 text-sm">Total Points</p>
        </div>
      </div>

      {/* Leaderboard */}
      <div className="glass-card">
        <div className="space-y-4">
          {leaderboard.map((entry, index) => (
            <motion.div
              key={entry.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
              className={`flex items-center space-x-4 p-4 rounded-lg transition-all duration-300 ${
                entry.id === user?.id 
                  ? 'bg-gradient-to-r from-primary-500/20 to-secondary-500/20 border border-primary-500/30' 
                  : 'hover:bg-white/5'
              }`}
            >
              {/* Rank */}
              <div className="flex items-center justify-center w-12">
                {getRankIcon(entry.rank)}
              </div>

              {/* Avatar */}
              <div className="relative">
                <img
                  src={entry.avatar || `https://ui-avatars.com/api/?name=${entry.name}&background=random`}
                  alt={entry.name}
                  className="w-12 h-12 rounded-full border-2 border-white/20"
                />
                {entry.id === user?.id && (
                  <div className="absolute -top-1 -right-1 w-4 h-4 bg-primary-500 rounded-full flex items-center justify-center">
                    <Star className="w-2 h-2 text-white" />
                  </div>
                )}
              </div>

              {/* User Info */}
              <div className="flex-1">
                <div className="flex items-center space-x-2">
                  <h3 className="text-white font-semibold">{entry.name}</h3>
                  <div className={`flex items-center space-x-1 ${getChangeColor(entry.change)}`}>
                    {getChangeIcon(entry.change)}
                    {entry.changeAmount > 0 && (
                      <span className="text-xs">{entry.changeAmount}</span>
                    )}
                  </div>
                </div>
                <div className="flex items-center space-x-4 text-sm text-gray-400">
                  <div className="flex items-center space-x-1">
                    <MapPin className="w-3 h-3" />
                    <span>{entry.ward}, {entry.city}</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <Zap className="w-3 h-3" />
                    <span>Level {entry.level}</span>
                  </div>
                </div>
              </div>

              {/* Stats */}
              <div className="hidden md:flex items-center space-x-6 text-sm">
                <div className="text-center">
                  <div className="text-white font-semibold">{entry.issuesReported}</div>
                  <div className="text-gray-400 text-xs">Reports</div>
                </div>
                <div className="text-center">
                  <div className="text-white font-semibold">{entry.volunteerHours}</div>
                  <div className="text-gray-400 text-xs">Hours</div>
                </div>
                <div className="text-center">
                  <div className="text-white font-semibold">{entry.points.toLocaleString()}</div>
                  <div className="text-gray-400 text-xs">Points</div>
                </div>
              </div>

              {/* Badges */}
              <div className="flex items-center space-x-1">
                {entry.badges.slice(0, 3).map((badge, badgeIndex) => (
                  <div
                    key={badgeIndex}
                    className={`w-8 h-8 rounded-full border-2 flex items-center justify-center text-sm ${getRarityColor(
                      badges.find(b => b.name === badge)?.rarity || 'common'
                    )}`}
                    title={badge}
                  >
                    {getBadgeIcon(badge)}
                  </div>
                ))}
                {entry.badges.length > 3 && (
                  <div className="w-8 h-8 rounded-full border-2 border-gray-500/50 bg-gray-500/10 flex items-center justify-center text-xs text-gray-400">
                    +{entry.badges.length - 3}
                  </div>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Badge Gallery */}
      <div className="glass-card">
        <h3 className="text-xl font-semibold text-white mb-6">Badge Gallery</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {badges.map((badge) => (
            <motion.div
              key={badge.id}
              whileHover={{ scale: 1.05 }}
              className={`p-4 rounded-lg border-2 text-center ${getRarityColor(badge.rarity)}`}
            >
              <div className="text-3xl mb-2">{badge.icon}</div>
              <h4 className="text-white font-semibold text-sm mb-1">{badge.name}</h4>
              <p className="text-gray-400 text-xs mb-2">{badge.description}</p>
              <div className="text-primary-400 text-xs font-medium">{badge.points} pts</div>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Leaderboard;
