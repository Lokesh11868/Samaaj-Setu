import { useState, useCallback, useMemo, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Users, 
  MessageSquare, 
  Heart, 
  Share2, 
  Award, 
  Calendar,
  MapPin,
  Clock,
  Filter,
  Search,
  TrendingUp,
  X,
  Plus,
  Edit3,
  Bookmark,
  Eye,
  ThumbsUp
} from 'lucide-react';
import { GlassCard } from '../components/ui/GlassCard';
import { useT } from '../utils/i18n';
import PostCard from '../components/community/PostCard';
import EventCard from '../components/community/EventCard';
import CreatePostModal from '../components/community/CreatePostModal';
import CreateEventModal from '../components/community/CreateEventModal';
import { toast } from 'react-hot-toast';
import { useStore } from '../store/useStore';

const Community = () => {
  const t = useT();
  const { user } = useStore();
  const [activeTab, setActiveTab] = useState('posts');
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [showNewPostModal, setShowNewPostModal] = useState(false);
  const [showEventModal, setShowEventModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [posts, setPosts] = useState<any[]>([]);
  const [events, setEvents] = useState<any[]>([]);
  const [stats, setStats] = useState({
    totalPosts: 0,
    totalEvents: 0,
    totalUsers: 0,
    activeEvents: 0
  });
  const [filters, setFilters] = useState({
    category: '',
    type: '',
    sortBy: 'createdAt',
    sortOrder: 'desc'
  });
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    hasNext: false
  });
  
  // Form states
  const [newPost, setNewPost] = useState({
    title: '',
    content: '',
    type: 'discussion',
    category: 'general',
    tags: [] as string[],
    images: [] as File[]
  });
  const [newEvent, setNewEvent] = useState({
    title: '',
    description: '',
    category: 'community_meeting',
    type: 'volunteer',
    startDate: '',
    endDate: '',
    location: { address: '', city: '', coordinates: [0, 0] },
    maxParticipants: 50,
    requirements: { skills: [], equipment: [], experience: 'none' },
    rewards: { points: 0, certificates: false },
    tags: [] as string[],
    images: [] as File[]
  });

  // API Functions
  const fetchPosts = async (page = 1) => {
    try {
      setLoading(true);
      const queryParams = new URLSearchParams({
        page: page.toString(),
        limit: '10',
        ...filters,
        ...(searchQuery && { search: searchQuery })
      });

      const response = await fetch(`http://localhost:5000/api/community/posts?${queryParams}`, {
        credentials: 'include'
      });
      
      const data = await response.json();
      
      if (data.success) {
        if (page === 1) {
          setPosts(data.posts);
        } else {
          setPosts(prev => [...prev, ...data.posts]);
        }
        setPagination(data.pagination);
      }
    } catch (error) {
      console.error('Error fetching posts:', error);
      toast.error('Failed to load posts');
    } finally {
      setLoading(false);
    }
  };

  const fetchEvents = async (page = 1) => {
    try {
      setLoading(true);
      const queryParams = new URLSearchParams({
        page: page.toString(),
        limit: '10',
        upcoming: 'true',
        ...(searchQuery && { search: searchQuery })
      });

      const response = await fetch(`http://localhost:5000/api/community/events?${queryParams}`, {
        credentials: 'include'
      });
      
      const data = await response.json();
      
      if (data.success) {
        if (page === 1) {
          setEvents(data.events);
        } else {
          setEvents(prev => [...prev, ...data.events]);
        }
        setPagination(data.pagination);
      }
    } catch (error) {
      console.error('Error fetching events:', error);
      toast.error('Failed to load events');
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/community/stats', {
        credentials: 'include'
      });
      
      const data = await response.json();
      
      if (data.success) {
        setStats(data.stats);
      }
    } catch (error) {
      console.error('Error fetching stats:', error);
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

      const data = await response.json();
      
      if (data.success) {
        setPosts(prev => prev.map(post => 
          post._id === postId 
            ? { ...post, likeCount: data.likeCount, isLiked: data.isLiked, userReaction: data.userReaction }
            : post
        ));
      }
    } catch (error) {
      console.error('Error liking post:', error);
      toast.error('Failed to like post');
    }
  };

  const handlePostComment = (postId: string) => {
    // Navigate to post detail page or open comment modal
    toast('Comment feature coming soon!', { icon: 'ℹ️' });
  };

  const handlePostShare = async (postId: string) => {
    try {
      const response = await fetch(`http://localhost:5000/api/community/posts/${postId}/share`, {
        method: 'POST',
        credentials: 'include'
      });

      const data = await response.json();
      
      if (data.success) {
        setPosts(prev => prev.map(post => 
          post._id === postId 
            ? { ...post, shareCount: data.shareCount }
            : post
        ));
        toast.success('Post shared successfully!');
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

      const data = await response.json();
      
      if (data.success) {
        setEvents(prev => prev.map(event => 
          event._id === eventId 
            ? { ...event, isParticipant: false, participantCount: data.participantCount || event.participantCount - 1 }
            : event
        ));
        toast.success(data.message);
      }
    } catch (error) {
      console.error('Error leaving event:', error);
      toast.error('Failed to leave event');
    }
  };

  const handlePostClick = (postId: string) => {
    // Navigate to post detail page
    toast('Post detail page coming soon!', { icon: 'ℹ️' });
  };

  const handleEventClick = (eventId: string) => {
    // Navigate to event detail page
    toast('Event detail page coming soon!', { icon: 'ℹ️' });
  };

  // Load data on component mount and when filters change
  useEffect(() => {
    if (activeTab === 'posts') {
      fetchPosts();
    } else if (activeTab === 'events') {
      fetchEvents();
    }
    fetchStats();
  }, [activeTab, filters, searchQuery]);

  const communityStats = [
    { label: 'Active Citizens', value: stats.totalUsers.toLocaleString(), icon: Users, color: 'from-blue-500 to-cyan-500' },
    { label: 'Community Posts', value: stats.totalPosts.toLocaleString(), icon: MessageSquare, color: 'from-purple-500 to-pink-500' },
    { label: 'Active Events', value: stats.activeEvents.toLocaleString(), icon: Clock, color: 'from-green-500 to-blue-500' },
    { label: 'Total Events', value: stats.totalEvents.toLocaleString(), icon: Calendar, color: 'from-orange-500 to-red-500' }
  ];

  // Removed hardcoded posts - using dynamic data from API

  const volunteerOpportunities = [
    {
      id: 1,
      title: 'Weekend Cleanup Drive',
      location: 'Central Park, CP',
      date: 'Dec 15, 2024',
      volunteers: 45,
      maxVolunteers: 100,
      points: 50,
      difficulty: 'Easy'
    },
    {
      id: 2,
      title: 'Tree Plantation Campaign',
      location: 'Ring Road, Delhi',
      date: 'Dec 20, 2024',
      volunteers: 78,
      maxVolunteers: 150,
      points: 75,
      difficulty: 'Medium'
    },
    {
      id: 3,
      title: 'Traffic Awareness Program',
      location: 'City Center, Mumbai',
      date: 'Dec 22, 2024',
      volunteers: 23,
      maxVolunteers: 50,
      points: 100,
      difficulty: 'Advanced'
    }
  ];

  const leaderboard = [
    { rank: 1, name: 'Arjun Patel', points: 2847, badge: '🏆', city: 'Ahmedabad' },
    { rank: 2, name: 'Sneha Reddy', points: 2234, badge: '🥈', city: 'Hyderabad' },
    { rank: 3, name: 'Vikram Singh', points: 1998, badge: '🥉', city: 'Jaipur' },
    { rank: 4, name: 'Meera Joshi', points: 1876, badge: '⭐', city: 'Pune' },
    { rank: 5, name: 'Rohit Gupta', points: 1654, badge: '⭐', city: 'Gurgaon' }
  ];

  const getPostTypeColor = (type: string) => {
    switch (type) {
      case 'success': return 'border-green-500/50 bg-green-500/10';
      case 'event': return 'border-blue-500/50 bg-blue-500/10';
      case 'achievement': return 'border-purple-500/50 bg-purple-500/10';
      default: return 'border-white/20 bg-white/5';
    }
  };

  const handleLike = (postId: number) => {
    setLikedPosts(prev => 
      prev.includes(postId) 
        ? prev.filter(id => id !== postId)
        : [...prev, postId]
    );
  };

  const handleComment = (postId: number) => {
    // Open comment modal or navigate to post detail
    alert(`Opening comments for post ${postId}`);
  };

  const handleShare = (postId: number) => {
    const post = communityPosts.find(p => p.id === postId);
    const shareData = {
      title: post?.title || 'Community Post',
      text: `Check out this community post: ${post?.title}`,
      url: window.location.href
    };
    
    if (navigator.share) {
      navigator.share(shareData);
    } else {
      navigator.clipboard.writeText(`${shareData.title} - ${shareData.url}`);
      alert('Post link copied to clipboard!');
    }
  };

  const handleJoinVolunteer = (opportunityId: number) => {
    setJoinedVolunteers(prev => 
      prev.includes(opportunityId) 
        ? prev.filter(id => id !== opportunityId)
        : [...prev, opportunityId]
    );
  };

  const handleStartDiscussion = () => {
    setShowNewPostModal(true);
  };

  const handleOrganizeEvent = () => {
    setShowEventModal(true);
  };

  const handleFindVolunteers = () => {
    setShowVolunteerModal(true);
  };

  const handleShareAchievement = () => {
    setShowAchievementModal(true);
  };

  const FilterModal = useMemo(() => {
    if (!showFilterModal) return null;
    
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
        onClick={() => setShowFilterModal(false)}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          className="bg-gray-900 border border-white/20 rounded-2xl p-6 w-full max-w-md"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-semibold text-white">Filter Posts</h3>
            <button
              onClick={() => setShowFilterModal(false)}
              className="text-gray-400 hover:text-white"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Post Type</label>
              <div className="space-y-2">
                {['All', 'Success Stories', 'Events', 'Achievements'].map((type) => (
                  <label key={type} className="flex items-center space-x-2">
                    <input type="checkbox" className="rounded" defaultChecked={type === 'All'} />
                    <span className="text-gray-300">{type}</span>
                  </label>
                ))}
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Location</label>
              <select className="w-full bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 text-white">
                <option>All Locations</option>
                <option>Sector 12</option>
                <option>MG Road</option>
                <option>City Center</option>
              </select>
            </div>
          </div>
          
          <div className="flex space-x-3 mt-6">
            <button
              onClick={() => setShowFilterModal(false)}
              className="flex-1 bg-gray-700 text-white py-2 rounded-lg hover:bg-gray-600"
            >
              Cancel
            </button>
            <button
              onClick={() => setShowFilterModal(false)}
              className="flex-1 bg-blue-500 text-white py-2 rounded-lg hover:bg-blue-600"
            >
              Apply Filters
            </button>
          </div>
        </motion.div>
      </motion.div>
    );
  }, [showFilterModal]);

  const handlePostTitleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setNewPost(prev => ({ ...prev, title: e.target.value }));
  }, []);

  const handlePostContentChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setNewPost(prev => ({ ...prev, content: e.target.value }));
  }, []);

  const handlePostCategoryChange = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => {
    setNewPost(prev => ({ ...prev, tags: [e.target.value] }));
  }, []);

  const handleTagToggle = useCallback((tag: string) => {
    setNewPost(prev => {
      const tags = prev.tags.includes(tag) 
        ? prev.tags.filter(t => t !== tag)
        : [...prev.tags, tag];
      return { ...prev, tags };
    });
  }, []);

  const NewPostModal = useMemo(() => {
    if (!showNewPostModal) return null;
    
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
        onClick={() => setShowNewPostModal(false)}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          className="bg-gray-900 border border-white/20 rounded-2xl p-6 w-full max-w-lg"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-semibold text-white">Start New Discussion</h3>
            <button
              onClick={() => setShowNewPostModal(false)}
              className="text-gray-400 hover:text-white"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
          
          <div className="space-y-4">
            <input
              type="text"
              placeholder="Discussion title..."
              value={newPost.title}
              onChange={handlePostTitleChange}
              className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <textarea
              placeholder="What's on your mind?"
              rows={4}
              value={newPost.content}
              onChange={handlePostContentChange}
              className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-400 resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Category</label>
              <select 
                className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-3 text-white focus:ring-2 focus:ring-blue-500"
                onChange={handlePostCategoryChange}
              >
                <option value="">Select category</option>
                <option value="general">General Discussion</option>
                <option value="help">Need Help</option>
                <option value="suggestion">Suggestion</option>
                <option value="announcement">Announcement</option>
              </select>
            </div>
            <div className="flex flex-wrap gap-2">
              {['#community', '#discussion', '#help', '#suggestion'].map((tag) => (
                <button
                  key={tag}
                  onClick={() => handleTagToggle(tag)}
                  className={`px-3 py-1 rounded-full text-sm transition-colors ${
                    newPost.tags.includes(tag)
                      ? 'bg-blue-500 text-white'
                      : 'bg-blue-500/20 text-blue-300 hover:bg-blue-500/30'
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>
          
          <div className="flex space-x-3 mt-6">
            <button
              onClick={() => {
                setShowNewPostModal(false);
                setNewPost({ title: '', content: '', tags: [] });
              }}
              className="flex-1 bg-gray-700 text-white py-2 rounded-lg hover:bg-gray-600 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={() => {
                if (newPost.title && newPost.content) {
                  // Create new post object
                  const newPostData = {
                    id: communityPosts.length + 1,
                    author: 'You',
                    avatar: '👤',
                    location: 'Your City',
                    time: 'Just now',
                    title: newPost.title,
                    content: newPost.content,
                    type: 'discussion',
                    likes: 0,
                    comments: 0,
                    shares: 0,
                    tags: newPost.tags
                  };
                  
                  // Add new post to the beginning of the posts array
                  setCommunityPosts(prev => [newPostData, ...prev]);
                  
                  setShowNewPostModal(false);
                  setNewPost({ title: '', content: '', tags: [] });
                  alert(`Discussion "${newPost.title}" posted successfully!`);
                } else {
                  alert('Please fill in both title and content.');
                }
              }}
              className="flex-1 bg-blue-500 text-white py-2 rounded-lg hover:bg-blue-600 transition-colors disabled:opacity-50"
              disabled={!newPost.title || !newPost.content}
            >
              Post Discussion
            </button>
          </div>
        </motion.div>
      </motion.div>
    );
  }, [showNewPostModal, newPost, handlePostTitleChange, handlePostContentChange, handlePostCategoryChange, handleTagToggle]);

  const handleEventTitleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setNewEvent(prev => ({ ...prev, title: e.target.value }));
  }, []);

  const handleEventDescriptionChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setNewEvent(prev => ({ ...prev, description: e.target.value }));
  }, []);

  const handleEventDateChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setNewEvent(prev => ({ ...prev, date: e.target.value }));
  }, []);

  const handleEventLocationChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setNewEvent(prev => ({ ...prev, location: e.target.value }));
  }, []);

  const handleEventVolunteersChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setNewEvent(prev => ({ ...prev, maxVolunteers: e.target.value }));
  }, []);

  const EventModal = useMemo(() => {
    if (!showEventModal) return null;
    
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
        onClick={() => setShowEventModal(false)}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          className="bg-gray-900 border border-white/20 rounded-2xl p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-semibold text-white flex items-center space-x-2">
              <Calendar className="w-6 h-6 text-blue-400" />
              <span>Organize Event</span>
            </h3>
            <button
              onClick={() => setShowEventModal(false)}
              className="text-gray-400 hover:text-white"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Event Title</label>
              <input
                type="text"
                placeholder="Enter event title..."
                value={newEvent.title}
                onChange={handleEventTitleChange}
                className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Description</label>
              <textarea
                placeholder="Describe your event..."
                rows={3}
                value={newEvent.description}
                onChange={handleEventDescriptionChange}
                className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-400 resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Date & Time</label>
                <input
                  type="datetime-local"
                  value={newEvent.date}
                  onChange={handleEventDateChange}
                  className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-3 text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Max Volunteers</label>
                <input
                  type="number"
                  placeholder="50"
                  value={newEvent.maxVolunteers}
                  onChange={handleEventVolunteersChange}
                  className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Location</label>
              <input
                type="text"
                placeholder="Event location..."
                value={newEvent.location}
                onChange={handleEventLocationChange}
                className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
          
          <div className="flex space-x-3 mt-6">
            <button
              onClick={() => {
                setShowEventModal(false);
                setNewEvent({ title: '', description: '', date: '', location: '', maxVolunteers: '' });
              }}
              className="flex-1 bg-gray-700 text-white py-2 rounded-lg hover:bg-gray-600 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={() => {
                if (newEvent.title && newEvent.description && newEvent.date && newEvent.location) {
                  setShowEventModal(false);
                  alert(`Event "${newEvent.title}" created successfully!`);
                  setNewEvent({ title: '', description: '', date: '', location: '', maxVolunteers: '' });
                } else {
                  alert('Please fill in all required fields.');
                }
              }}
              className="flex-1 bg-blue-500 text-white py-2 rounded-lg hover:bg-blue-600 transition-colors"
            >
              Create Event
            </button>
          </div>
        </motion.div>
      </motion.div>
    );
  }, [showEventModal, newEvent, handleEventTitleChange, handleEventDescriptionChange, handleEventDateChange, handleEventLocationChange, handleEventVolunteersChange]);

  const handleVolunteerTitleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setVolunteerRequest(prev => ({ ...prev, title: e.target.value }));
  }, []);

  const handleVolunteerDescriptionChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setVolunteerRequest(prev => ({ ...prev, description: e.target.value }));
  }, []);

  const handleVolunteerSkillsChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setVolunteerRequest(prev => ({ ...prev, skills: e.target.value }));
  }, []);

  const handleVolunteerDurationChange = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => {
    setVolunteerRequest(prev => ({ ...prev, duration: e.target.value }));
  }, []);

  const VolunteerModal = useMemo(() => {
    if (!showVolunteerModal) return null;
    
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
        onClick={() => setShowVolunteerModal(false)}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          className="bg-gray-900 border border-white/20 rounded-2xl p-6 w-full max-w-lg"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-semibold text-white flex items-center space-x-2">
              <Users className="w-6 h-6 text-green-400" />
              <span>Find Volunteers</span>
            </h3>
            <button
              onClick={() => setShowVolunteerModal(false)}
              className="text-gray-400 hover:text-white"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Request Title</label>
              <input
                type="text"
                placeholder="What help do you need?"
                value={volunteerRequest.title}
                onChange={handleVolunteerTitleChange}
                className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:ring-2 focus:ring-green-500 focus:border-transparent"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Description</label>
              <textarea
                placeholder="Describe the volunteer work needed..."
                rows={3}
                value={volunteerRequest.description}
                onChange={handleVolunteerDescriptionChange}
                className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-400 resize-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Skills Needed</label>
                <input
                  type="text"
                  placeholder="e.g., Photography, Organization"
                  value={volunteerRequest.skills}
                  onChange={handleVolunteerSkillsChange}
                  className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:ring-2 focus:ring-green-500 focus:border-transparent"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Duration</label>
                <select
                  value={volunteerRequest.duration}
                  onChange={handleVolunteerDurationChange}
                  className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-3 text-white focus:ring-2 focus:ring-green-500"
                >
                  <option value="">Select duration</option>
                  <option value="1-2 hours">1-2 hours</option>
                  <option value="Half day">Half day</option>
                  <option value="Full day">Full day</option>
                  <option value="Multiple days">Multiple days</option>
                  <option value="Ongoing">Ongoing</option>
                </select>
              </div>
            </div>
          </div>
          
          <div className="flex space-x-3 mt-6">
            <button
              onClick={() => {
                setShowVolunteerModal(false);
                setVolunteerRequest({ title: '', description: '', skills: '', duration: '' });
              }}
              className="flex-1 bg-gray-700 text-white py-2 rounded-lg hover:bg-gray-600 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={() => {
                if (volunteerRequest.title && volunteerRequest.description) {
                  setShowVolunteerModal(false);
                  alert(`Volunteer request "${volunteerRequest.title}" posted successfully!`);
                  setVolunteerRequest({ title: '', description: '', skills: '', duration: '' });
                } else {
                  alert('Please fill in title and description.');
                }
              }}
              className="flex-1 bg-green-500 text-white py-2 rounded-lg hover:bg-green-600 transition-colors"
            >
              Post Request
            </button>
          </div>
        </motion.div>
      </motion.div>
    );
  }, [showVolunteerModal, volunteerRequest, handleVolunteerTitleChange, handleVolunteerDescriptionChange, handleVolunteerSkillsChange, handleVolunteerDurationChange]);

  const handleAchievementTitleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setAchievement(prev => ({ ...prev, title: e.target.value }));
  }, []);

  const handleAchievementDescriptionChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setAchievement(prev => ({ ...prev, description: e.target.value }));
  }, []);

  const handleAchievementCategoryChange = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => {
    setAchievement(prev => ({ ...prev, category: e.target.value }));
  }, []);

  const handleAchievementImpactChange = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => {
    setAchievement(prev => ({ ...prev, impact: e.target.value }));
  }, []);

  const AchievementModal = useMemo(() => {
    if (!showAchievementModal) return null;
    
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
        onClick={() => setShowAchievementModal(false)}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          className="bg-gray-900 border border-white/20 rounded-2xl p-6 w-full max-w-lg"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-semibold text-white flex items-center space-x-2">
              <Award className="w-6 h-6 text-purple-400" />
              <span>Share Achievement</span>
            </h3>
            <button
              onClick={() => setShowAchievementModal(false)}
              className="text-gray-400 hover:text-white"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Achievement Title</label>
              <input
                type="text"
                placeholder="What did you accomplish?"
                value={achievement.title}
                onChange={handleAchievementTitleChange}
                className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Description</label>
              <textarea
                placeholder="Tell us about your achievement..."
                rows={3}
                value={achievement.description}
                onChange={handleAchievementDescriptionChange}
                className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-400 resize-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Category</label>
                <select
                  value={achievement.category}
                  onChange={handleAchievementCategoryChange}
                  className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-3 text-white focus:ring-2 focus:ring-purple-500"
                >
                  <option value="">Select category</option>
                  <option value="environmental">Environmental</option>
                  <option value="community">Community Service</option>
                  <option value="infrastructure">Infrastructure</option>
                  <option value="education">Education</option>
                  <option value="health">Health & Safety</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Impact Level</label>
                <select
                  value={achievement.impact}
                  onChange={handleAchievementImpactChange}
                  className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-3 text-white focus:ring-2 focus:ring-purple-500"
                >
                  <option value="">Select impact</option>
                  <option value="individual">Individual</option>
                  <option value="local">Local Community</option>
                  <option value="citywide">City-wide</option>
                  <option value="regional">Regional</option>
                </select>
              </div>
            </div>
          </div>
          
          <div className="flex space-x-3 mt-6">
            <button
              onClick={() => {
                setShowAchievementModal(false);
                setAchievement({ title: '', description: '', category: '', impact: '' });
              }}
              className="flex-1 bg-gray-700 text-white py-2 rounded-lg hover:bg-gray-600 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={() => {
                if (achievement.title && achievement.description) {
                  setShowAchievementModal(false);
                  alert(`Achievement "${achievement.title}" shared successfully!`);
                  setAchievement({ title: '', description: '', category: '', impact: '' });
                } else {
                  alert('Please fill in title and description.');
                }
              }}
              className="flex-1 bg-purple-500 text-white py-2 rounded-lg hover:bg-purple-600 transition-colors"
            >
              Share Achievement
            </button>
          </div>
        </motion.div>
      </motion.div>
    );
  }, [showAchievementModal, achievement, handleAchievementTitleChange, handleAchievementDescriptionChange, handleAchievementCategoryChange, handleAchievementImpactChange]);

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
            {t('communityHubTitle')}
          </h1>
          <p className="text-gray-300">{t('communityHubSubtitle')}</p>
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
                  placeholder={t('searchCommunityPlaceholder')}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-white/10 border border-white/20 rounded-xl pl-12 pr-4 py-3 text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setShowFilterModal(true)}
                className="bg-white/10 border border-white/20 rounded-xl px-6 py-3 flex items-center space-x-2 hover:bg-white/20 transition-colors"
              >
                <Filter className="w-5 h-5" />
                <span>{t('filter')}</span>
              </motion.button>
            </motion.div>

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

            {activeTab === 'events' && (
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
            )}

            {activeTab === 'blogs' && (
              <div className="space-y-6">
                <div className="text-center py-12">
                  <Edit3 className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-white mb-2">Blog Feature Coming Soon</h3>
                  <p className="text-gray-400 mb-6">Share detailed articles about civic initiatives, environmental projects, and community success stories.</p>
                </div>
              </div>
            )}

            {activeTab === 'volunteers' && (
              <div className="space-y-6">
                {volunteerOpportunities.map((opportunity, index) => (
                  <motion.div
                    key={opportunity.id}
                    initial={{ opacity: 0, y: 50 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                  >
                    <GlassCard hoverable>
                      <div className="flex justify-between items-start mb-4">
                        <div>
                          <h3 className="text-lg font-semibold text-white mb-2">
                            {opportunity.title}
                          </h3>
                          <div className="flex items-center space-x-4 text-sm text-gray-400">
                            <div className="flex items-center space-x-1">
                              <MapPin className="w-4 h-4" />
                              <span>{opportunity.location}</span>
                            </div>
                            <div className="flex items-center space-x-1">
                              <Calendar className="w-4 h-4" />
                              <span>{opportunity.date}</span>
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-yellow-400 font-semibold">
                            +{opportunity.points} {t('pointsLabel')}
                          </div>
                          <div className={`text-xs px-2 py-1 rounded-full mt-1 ${
                            opportunity.difficulty === 'Easy' ? 'bg-green-500/20 text-green-400' :
                            opportunity.difficulty === 'Medium' ? 'bg-yellow-500/20 text-yellow-400' :
                            'bg-red-500/20 text-red-400'
                          }`}>
                            {opportunity.difficulty === 'Easy' ? t('difficultyEasy') : opportunity.difficulty === 'Medium' ? t('difficultyMedium') : t('difficultyAdvanced')}
                          </div>
                        </div>
                      </div>

                      <div className="mb-4">
                        <div className="flex justify-between text-sm text-gray-400 mb-2">
                          <span>Volunteers: {opportunity.volunteers}/{opportunity.maxVolunteers}</span>
                          <span>{Math.round((opportunity.volunteers / opportunity.maxVolunteers) * 100)}%</span>
                        </div>
                        <div className="w-full bg-gray-700 rounded-full h-2">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${(opportunity.volunteers / opportunity.maxVolunteers) * 100}%` }}
                            className="bg-gradient-to-r from-blue-500 to-green-500 h-2 rounded-full"
                            transition={{ duration: 1, delay: index * 0.2 }}
                          />
                        </div>
                      </div>

                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => handleJoinVolunteer(opportunity.id)}
                        className={`w-full py-3 rounded-xl font-semibold transition-all ${
                          joinedVolunteers.includes(opportunity.id)
                            ? 'bg-gray-600 text-gray-300 cursor-not-allowed'
                            : 'bg-gradient-to-r from-green-500 to-blue-500 hover:from-green-600 hover:to-blue-600'
                        }`}
                        disabled={joinedVolunteers.includes(opportunity.id)}
                      >
                        {joinedVolunteers.includes(opportunity.id) ? 'Joined!' : t('joinAsVolunteer')}
                      </motion.button>
                    </GlassCard>
                  </motion.div>
                ))}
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
                  <h3 className="text-lg font-semibold text-white">{t('topContributors')}</h3>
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
                        <div className="text-xs text-gray-400">{t('pointsLabel')}</div>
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
                  
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => toast('Achievement sharing coming soon!', { icon: '🏆' })}
                    className="w-full bg-gradient-to-r from-orange-500 to-red-500 p-3 rounded-xl flex items-center space-x-3 font-medium hover:opacity-90 transition-opacity"
                  >
                    <Award className="w-5 h-5" />
                    <span>Share Achievement</span>
                  </motion.button>
                </div>
              </GlassCard>
            </motion.div>

            {/* Community Rules */}
            <motion.div
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.4 }}
            >
              <GlassCard>
                <h3 className="text-lg font-semibold text-white mb-4">{t('communityGuidelines')}</h3>
                <div className="space-y-3 text-sm text-gray-300">
                  <div className="flex items-start space-x-2">
                    <div className="w-2 h-2 bg-blue-400 rounded-full mt-2 flex-shrink-0"></div>
                    <p>{t('cgRespectful')}</p>
                  </div>
                  <div className="flex items-start space-x-2">
                    <div className="w-2 h-2 bg-green-400 rounded-full mt-2 flex-shrink-0"></div>
                    <p>{t('cgVerifiedInfo')}</p>
                  </div>
                  <div className="flex items-start space-x-2">
                    <div className="w-2 h-2 bg-purple-400 rounded-full mt-2 flex-shrink-0"></div>
                    <p>{t('cgCollaborate')}</p>
                  </div>
                  <div className="flex items-start space-x-2">
                    <div className="w-2 h-2 bg-orange-400 rounded-full mt-2 flex-shrink-0"></div>
                    <p>{t('cgSupport')}</p>
                  </div>
                </div>
              </GlassCard>
            </motion.div>
          </div>
        </div>
      </div>
      
      {/* Modals */}
      {FilterModal}
      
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