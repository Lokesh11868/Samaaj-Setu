import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Users, 
  MessageSquare, 
  Calendar,
  Clock,
  Filter,
  Search,
  TrendingUp,
  Plus,
  Edit3
} from 'lucide-react';
import { GlassCard } from '../components/ui/GlassCard';
import PostCard from '../components/community/PostCard';
import EventCard from '../components/community/EventCard';
import CreatePostModal from '../components/community/CreatePostModal';
import CreateEventModal from '../components/community/CreateEventModal';
import { toast } from 'react-hot-toast';

const Community = () => {
  const [activeTab, setActiveTab] = useState('posts');
  const [searchQuery, setSearchQuery] = useState('');
  const [showNewPostModal, setShowNewPostModal] = useState(false);
  const [showEventModal, setShowEventModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [posts, setPosts] = useState<any[]>([]);
  const [events, setEvents] = useState<any[]>([]);
  const [stats, setStats] = useState({
    totalPosts: 0,
    totalEvents: 0,
    totalUsers: 1247,
    activeEvents: 0
  });

  // API Functions
  const fetchPosts = async (page = 1) => {
    try {
      setLoading(true);
      const queryParams = new URLSearchParams({
        page: page.toString(),
        limit: '10',
        ...(searchQuery && { search: searchQuery })
      });

      const response = await fetch(`http://localhost:5000/api/community/posts?${queryParams}`, {
        credentials: 'include'
      });
      
      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setPosts(data.posts || []);
        }
      }
    } catch (error) {
      console.error('Error fetching posts:', error);
      // Don't show error toast for now since backend might not be running
    } finally {
      setLoading(false);
    }
  };

  const fetchEvents = async (page = 1) => {
    try {
      setLoading(true);
      console.log('Fetching events...');
      
      const queryParams = new URLSearchParams({
        page: page.toString(),
        limit: '10',
        // Removed upcoming: 'true' to show all events
        ...(searchQuery && { search: searchQuery })
      });

      const url = `http://localhost:5000/api/community/events?${queryParams}`;
      console.log('Events API URL:', url);

      const response = await fetch(url, {
        credentials: 'include'
      });
      
      console.log('Events response status:', response.status);
      
      if (response.ok) {
        const data = await response.json();
        console.log('Events API response:', data);
        
        if (data.success) {
          const fetchedEvents = data.events || [];
          setEvents(fetchedEvents);
          console.log('Set events:', fetchedEvents.length, 'events');
        } else {
          console.log('Events API returned success: false', data.message);
        }
      } else {
        console.log('Events API failed with status:', response.status);
      }
    } catch (error) {
      console.error('Error fetching events:', error);
      // Don't show error toast for now since backend might not be running
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/community/stats', {
        credentials: 'include'
      });
      
      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setStats(data.stats);
        }
      }
    } catch (error) {
      console.error('Error fetching stats:', error);
      // Use default stats if API fails
    }
  };

  // Event handlers
  const handlePostLike = async (postId: string, reaction: string) => {
    try {
      const response = await fetch(`http://localhost:5000/api/community/posts/${postId}/like`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ reaction })
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setPosts(prev => prev.map(post => 
            post._id === postId 
              ? { ...post, likeCount: data.likeCount, isLiked: data.isLiked, userReaction: data.userReaction }
              : post
          ));
        }
      }
    } catch (error) {
      console.error('Error liking post:', error);
      toast.error('Failed to like post');
    }
  };

  const handlePostComment = (postId: string) => {
    toast('Comment feature coming soon!', { icon: 'ℹ️' });
  };

  const handlePostShare = async (postId: string) => {
    try {
      const response = await fetch(`http://localhost:5000/api/community/posts/${postId}/share`, {
        method: 'POST',
        credentials: 'include'
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setPosts(prev => prev.map(post => 
            post._id === postId 
              ? { ...post, shareCount: data.shareCount }
              : post
          ));
          toast.success('Post shared successfully!');
        }
      }
    } catch (error) {
      console.error('Error sharing post:', error);
      toast.error('Failed to share post');
    }
  };

  const handleEventJoin = async (eventId: string) => {
    try {
      const response = await fetch(`http://localhost:5000/api/community/events/${eventId}/join`, {
        method: 'POST',
        credentials: 'include'
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setEvents(prev => prev.map(event => 
            event._id === eventId 
              ? { ...event, isParticipant: true, participantCount: data.participantCount || event.participantCount + 1 }
              : event
          ));
          toast.success(data.message);
        } else {
          toast.error(data.message);
        }
      }
    } catch (error) {
      console.error('Error joining event:', error);
      toast.error('Failed to join event');
    }
  };

  const handleEventLeave = async (eventId: string) => {
    try {
      const response = await fetch(`http://localhost:5000/api/community/events/${eventId}/leave`, {
        method: 'POST',
        credentials: 'include'
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setEvents(prev => prev.map(event => 
            event._id === eventId 
              ? { ...event, isParticipant: false, participantCount: data.participantCount || event.participantCount - 1 }
              : event
          ));
          toast.success(data.message);
        }
      }
    } catch (error) {
      console.error('Error leaving event:', error);
      toast.error('Failed to leave event');
    }
  };

  const handlePostClick = (postId: string) => {
    toast('Post detail page coming soon!', { icon: 'ℹ️' });
  };

  const handleEventClick = (eventId: string) => {
    toast('Event detail page coming soon!', { icon: 'ℹ️' });
  };

  // Load data on component mount and when filters change
  useEffect(() => {
    console.log('useEffect triggered - activeTab:', activeTab, 'searchQuery:', searchQuery);
    
    if (activeTab === 'posts') {
      console.log('Calling fetchPosts()');
      fetchPosts();
    } else if (activeTab === 'events') {
      console.log('Calling fetchEvents()');
      fetchEvents();
    }
    fetchStats();
  }, [activeTab, searchQuery]);

  const communityStats = [
    { label: 'Active Citizens', value: stats.totalUsers.toLocaleString(), icon: Users, color: 'from-blue-500 to-cyan-500' },
    { label: 'Community Posts', value: stats.totalPosts.toLocaleString(), icon: MessageSquare, color: 'from-purple-500 to-pink-500' },
    { label: 'Active Events', value: stats.activeEvents.toLocaleString(), icon: Clock, color: 'from-green-500 to-blue-500' },
    { label: 'Total Events', value: stats.totalEvents.toLocaleString(), icon: Calendar, color: 'from-orange-500 to-red-500' }
  ];

  const leaderboard = [
    { rank: 1, name: 'Arjun Patel', points: 2847, badge: '🏆', city: 'Ahmedabad' },
    { rank: 2, name: 'Sneha Reddy', points: 2234, badge: '🥈', city: 'Hyderabad' },
    { rank: 3, name: 'Vikram Singh', points: 1998, badge: '🥉', city: 'Jaipur' },
    { rank: 4, name: 'Meera Joshi', points: 1876, badge: '⭐', city: 'Pune' },
    { rank: 5, name: 'Rohit Gupta', points: 1654, badge: '⭐', city: 'Gurgaon' }
  ];

  return (
    <div className="min-h-screen pt-24 px-6">
      <div className="container mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent mb-2">
            Community Hub
          </h1>
          <p className="text-gray-300">Connect, collaborate, and create positive change in your community</p>
        </motion.div>

        {/* Community Stats */}
        <div className="grid md:grid-cols-4 gap-6 mb-8">
          {communityStats.map((stat, index) => {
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
                      <div className="text-2xl font-bold text-white mb-1">
                        {stat.value}
                      </div>
                      <div className="text-gray-400 text-sm">{stat.label}</div>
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

        <div className="grid lg:grid-cols-4 gap-8">
          {/* Main Feed */}
          <div className="lg:col-span-3">
            {/* Navigation Tabs */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="flex space-x-1 bg-white/5 p-1 rounded-xl mb-8"
            >
              {[
                { id: 'posts', label: 'Community Posts', icon: MessageSquare },
                { id: 'events', label: 'Events', icon: Calendar },
                { id: 'blogs', label: 'Blogs', icon: Edit3 }
              ].map((tab) => {
                const Icon = tab.icon;
                return (
                  <motion.button
                    key={tab.id}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex-1 flex items-center justify-center space-x-2 py-3 px-4 rounded-lg font-medium transition-all ${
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

            {/* Search and Filter */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex gap-4 mb-8"
            >
              <div className="flex-1 relative">
                <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search community posts and events..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-white/10 border border-white/20 rounded-xl pl-12 pr-4 py-3 text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="bg-white/10 border border-white/20 rounded-xl px-6 py-3 flex items-center space-x-2 hover:bg-white/20 transition-colors"
              >
                <Filter className="w-5 h-5" />
                <span>Filter</span>
              </motion.button>
            </motion.div>

            {/* Create Post Button - Only show on Posts tab */}
            {activeTab === 'posts' && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-6"
              >
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setShowNewPostModal(true)}
                  className="w-full bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white py-4 px-6 rounded-xl font-semibold transition-all flex items-center justify-center space-x-3 shadow-lg"
                >
                  <MessageSquare className="w-6 h-6" />
                  <span>Create New Post</span>
                  <div className="bg-white/20 px-2 py-1 rounded-full text-sm">
                    Share Ideas
                  </div>
                </motion.button>
              </motion.div>
            )}

            {/* Create Event Button - Only show on Events tab */}
            {activeTab === 'events' && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-6"
              >
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setShowEventModal(true)}
                  className="w-full bg-gradient-to-r from-green-500 to-blue-500 hover:from-green-600 hover:to-blue-600 text-white py-4 px-6 rounded-xl font-semibold transition-all flex items-center justify-center space-x-3 shadow-lg"
                >
                  <Calendar className="w-6 h-6" />
                  <span>Create New Event</span>
                  <div className="bg-white/20 px-2 py-1 rounded-full text-sm">
                    + Upload Images
                  </div>
                </motion.button>
              </motion.div>
            )}

            {/* Content based on active tab */}
            {activeTab === 'posts' && (
              <div className="space-y-6">
                {loading && posts.length === 0 ? (
                  <div className="flex items-center justify-center py-12">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
                  </div>
                ) : posts.length === 0 ? (
                  <div className="text-center py-12">
                    <MessageSquare className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-xl font-semibold text-white mb-2">No posts yet</h3>
                    <p className="text-gray-400 mb-6">Be the first to share something with the community!</p>
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => setShowNewPostModal(true)}
                      className="bg-gradient-to-r from-blue-500 to-purple-500 px-6 py-3 rounded-xl font-semibold flex items-center space-x-2 mx-auto"
                    >
                      <Plus className="w-5 h-5" />
                      <span>Create Post</span>
                    </motion.button>
                  </div>
                ) : (
                  posts.map((post) => (
                    <PostCard
                      key={post._id}
                      post={post}
                      onLike={handlePostLike}
                      onComment={handlePostComment}
                      onShare={handlePostShare}
                      onPostClick={handlePostClick}
                    />
                  ))
                )}
              </div>
            )}

            {activeTab === 'events' && (() => {
              console.log('Rendering events tab - loading:', loading, 'events.length:', events.length, 'events:', events);
              return (
                <div className="space-y-6">
                  {loading && events.length === 0 ? (
                  <div className="flex items-center justify-center py-12">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
                  </div>
                ) : events.length === 0 ? (
                  <div className="text-center py-12">
                    <Calendar className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-xl font-semibold text-white mb-2">No upcoming events</h3>
                    <p className="text-gray-400 mb-6">Create an event to bring the community together!</p>
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => setShowEventModal(true)}
                      className="bg-gradient-to-r from-green-500 to-blue-500 px-6 py-3 rounded-xl font-semibold flex items-center space-x-2 mx-auto"
                    >
                      <Plus className="w-5 h-5" />
                      <span>Create Event</span>
                    </motion.button>
                  </div>
                ) : (
                  events.map((event) => (
                    <EventCard
                      key={event._id}
                      event={event}
                      onJoin={handleEventJoin}
                      onLeave={handleEventLeave}
                      onEventClick={handleEventClick}
                    />
                  ))
                )}
                </div>
              );
            })()}

            {activeTab === 'blogs' && (
              <div className="space-y-6">
                <div className="text-center py-12">
                  <Edit3 className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-white mb-2">Blog Feature Coming Soon</h3>
                  <p className="text-gray-400 mb-6">Share detailed articles about civic initiatives, environmental projects, and community success stories.</p>
                </div>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-8">
            {/* Community Leaderboard */}
            <motion.div
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
            >
              <GlassCard>
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-lg font-semibold text-white">Top Contributors</h3>
                  <TrendingUp className="w-5 h-5 text-green-400" />
                </div>
                
                <div className="space-y-4">
                  {leaderboard.map((user, index) => (
                    <motion.div
                      key={user.rank}
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className="flex items-center justify-between"
                    >
                      <div className="flex items-center space-x-3">
                        <div className="text-2xl">{user.badge}</div>
                        <div>
                          <div className="font-medium text-white">{user.name}</div>
                          <div className="text-sm text-gray-400">{user.city}</div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-semibold text-yellow-400">
                          {user.points}
                        </div>
                        <div className="text-xs text-gray-400">points</div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </GlassCard>
            </motion.div>

            {/* Quick Actions */}
            <motion.div
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
            >
              <GlassCard>
                <h3 className="text-lg font-semibold text-white mb-4">Quick Actions</h3>
                <div className="space-y-3">
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setShowNewPostModal(true)}
                    className="w-full bg-gradient-to-r from-blue-500 to-purple-500 p-3 rounded-xl flex items-center space-x-3 font-medium hover:opacity-90 transition-opacity"
                  >
                    <MessageSquare className="w-5 h-5" />
                    <span>Create Post</span>
                  </motion.button>
                  
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setShowEventModal(true)}
                    className="w-full bg-gradient-to-r from-green-500 to-blue-500 p-3 rounded-xl flex items-center space-x-3 font-medium hover:opacity-90 transition-opacity"
                  >
                    <Calendar className="w-5 h-5" />
                    <span>Organize Event</span>
                  </motion.button>
                  
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => toast('Blog creation coming soon!', { icon: '✍️' })}
                    className="w-full bg-gradient-to-r from-purple-500 to-pink-500 p-3 rounded-xl flex items-center space-x-3 font-medium hover:opacity-90 transition-opacity"
                  >
                    <Edit3 className="w-5 h-5" />
                    <span>Write Blog</span>
                  </motion.button>
                </div>
              </GlassCard>
            </motion.div>
          </div>
        </div>
      </div>
      
      {/* Modals */}
      <CreatePostModal
        isOpen={showNewPostModal}
        onClose={() => setShowNewPostModal(false)}
        onPostCreated={() => {
          if (activeTab === 'posts') {
            fetchPosts();
          }
        }}
      />
      
      <CreateEventModal
        isOpen={showEventModal}
        onClose={() => setShowEventModal(false)}
        onEventCreated={() => {
          if (activeTab === 'events') {
            fetchEvents();
          }
        }}
      />
    </div>
  );
};

export default Community;
