import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  Heart, 
  MessageSquare, 
  Share2, 
  MapPin, 
  Clock, 
  MoreHorizontal,
  ThumbsUp,
  Smile,
  Award,
  Eye
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface PostCardProps {
  post: {
    _id: string;
    title: string;
    content: string;
    author: {
      _id: string;
      name: string;
      avatar?: string;
    };
    type: string;
    category: string;
    tags: string[];
    images?: Array<{ url: string; caption?: string }>;
    location?: {
      address: string;
      city: string;
    };
    likeCount: number;
    commentCount: number;
    shareCount: number;
    views: number;
    isLiked: boolean;
    userReaction?: string;
    createdAt: string;
  };
  onLike: (postId: string, reaction: string) => void;
  onComment: (postId: string) => void;
  onShare: (postId: string) => void;
  onPostClick: (postId: string) => void;
}

const PostCard: React.FC<PostCardProps> = ({
  post,
  onLike,
  onComment,
  onShare,
  onPostClick
}) => {
  const [showReactions, setShowReactions] = useState(false);

  const reactions = [
    { type: 'like', icon: ThumbsUp, color: 'text-blue-500', label: 'Like' },
    { type: 'love', icon: Heart, color: 'text-red-500', label: 'Love' },
    { type: 'support', icon: Award, color: 'text-green-500', label: 'Support' },
    { type: 'celebrate', icon: Smile, color: 'text-yellow-500', label: 'Celebrate' }
  ];

  const getPostTypeColor = (type: string) => {
    switch (type) {
      case 'blog': return 'border-purple-500/50 bg-purple-500/10';
      case 'success_story': return 'border-green-500/50 bg-green-500/10';
      case 'question': return 'border-blue-500/50 bg-blue-500/10';
      case 'announcement': return 'border-orange-500/50 bg-orange-500/10';
      default: return 'border-white/20 bg-white/5';
    }
  };

  const getCategoryIcon = (category: string) => {
    const icons: { [key: string]: string } = {
      waste_management: '♻️',
      river_cleaning: '🌊',
      tree_plantation: '🌳',
      traffic_management: '🚦',
      infrastructure: '🏗️',
      community_service: '🤝',
      environmental: '🌍',
      volunteering: '👥',
      open_source: '💻',
      general: '💬'
    };
    return icons[category] || '💬';
  };

  const handleReaction = (reactionType: string) => {
    onLike(post._id, reactionType);
    setShowReactions(false);
  };

  const truncateContent = (content: string, maxLength: number = 300) => {
    if (content.length <= maxLength) return content;
    return content.substring(0, maxLength) + '...';
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={`bg-gray-900/50 backdrop-blur-sm border rounded-2xl p-6 hover:border-blue-500/50 transition-all cursor-pointer ${getPostTypeColor(post.type)}`}
      onClick={() => onPostClick(post._id)}
    >
      {/* Post Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center text-white font-semibold">
            {post.author.avatar || post.author.name.charAt(0).toUpperCase()}
          </div>
          <div>
            <div className="font-semibold text-white">{post.author.name}</div>
            <div className="flex items-center space-x-2 text-sm text-gray-400">
              <span className="text-lg">{getCategoryIcon(post.category)}</span>
              <span className="capitalize">{post.category.replace('_', ' ')}</span>
              <span>•</span>
              <Clock className="w-4 h-4" />
              <span>{formatDistanceToNow(new Date(post.createdAt), { addSuffix: true })}</span>
            </div>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <div className="flex items-center space-x-1 text-gray-400 text-sm">
            <Eye className="w-4 h-4" />
            <span>{post.views}</span>
          </div>
          <button className="text-gray-400 hover:text-white p-1 rounded-full hover:bg-white/10">
            <MoreHorizontal className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Post Content */}
      <div className="mb-4">
        <h3 className="text-lg font-semibold text-white mb-2 line-clamp-2">
          {post.title}
        </h3>
        <p className="text-gray-300 leading-relaxed">
          {truncateContent(post.content)}
        </p>
      </div>

      {/* Post Images */}
      {post.images && post.images.length > 0 && (
        <div className="mb-4 rounded-xl overflow-hidden">
          <img
            src={`http://localhost:5000${post.images[0].url}`}
            alt={post.images[0].caption || 'Post image'}
            className="w-full h-48 object-cover"
          />
        </div>
      )}

      {/* Location */}
      {post.location && (
        <div className="flex items-center space-x-2 text-sm text-gray-400 mb-4">
          <MapPin className="w-4 h-4" />
          <span>{post.location.address}, {post.location.city}</span>
        </div>
      )}

      {/* Tags */}
      {post.tags && post.tags.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-4">
          {post.tags.slice(0, 3).map((tag, index) => (
            <span
              key={index}
              className="px-3 py-1 bg-blue-500/20 text-blue-300 rounded-full text-xs font-medium"
            >
              #{tag}
            </span>
          ))}
          {post.tags.length > 3 && (
            <span className="px-3 py-1 bg-gray-500/20 text-gray-400 rounded-full text-xs">
              +{post.tags.length - 3} more
            </span>
          )}
        </div>
      )}

      {/* Post Actions */}
      <div className="flex items-center justify-between pt-4 border-t border-white/10">
        <div className="flex items-center space-x-6">
          {/* Like with Reactions */}
          <div className="relative">
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onMouseEnter={() => setShowReactions(true)}
              onMouseLeave={() => setShowReactions(false)}
              onClick={(e) => {
                e.stopPropagation();
                if (!post.isLiked) {
                  handleReaction('like');
                } else {
                  setShowReactions(!showReactions);
                }
              }}
              className={`flex items-center space-x-2 transition-colors ${
                post.isLiked
                  ? reactions.find(r => r.type === post.userReaction)?.color || 'text-blue-400'
                  : 'text-gray-400 hover:text-blue-400'
              }`}
            >
              {post.userReaction ? (
                React.createElement(
                  reactions.find(r => r.type === post.userReaction)?.icon || Heart,
                  { className: 'w-5 h-5 fill-current' }
                )
              ) : (
                <Heart className={`w-5 h-5 ${post.isLiked ? 'fill-current' : ''}`} />
              )}
              <span>{post.likeCount}</span>
            </motion.button>

            {/* Reaction Picker */}
            {showReactions && (
              <motion.div
                initial={{ opacity: 0, scale: 0.8, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                className="absolute bottom-full left-0 mb-2 bg-gray-800 border border-gray-600 rounded-lg p-2 flex space-x-2 shadow-lg z-10"
                onMouseEnter={() => setShowReactions(true)}
                onMouseLeave={() => setShowReactions(false)}
              >
                {reactions.map((reaction) => {
                  const Icon = reaction.icon;
                  return (
                    <button
                      key={reaction.type}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleReaction(reaction.type);
                      }}
                      className={`p-2 rounded-full hover:bg-gray-700 transition-colors ${reaction.color}`}
                      title={reaction.label}
                    >
                      <Icon className="w-5 h-5" />
                    </button>
                  );
                })}
              </motion.div>
            )}
          </div>

          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={(e) => {
              e.stopPropagation();
              onComment(post._id);
            }}
            className="flex items-center space-x-2 text-gray-400 hover:text-blue-400 transition-colors"
          >
            <MessageSquare className="w-5 h-5" />
            <span>{post.commentCount}</span>
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={(e) => {
              e.stopPropagation();
              onShare(post._id);
            }}
            className="flex items-center space-x-2 text-gray-400 hover:text-green-400 transition-colors"
          >
            <Share2 className="w-5 h-5" />
            <span>{post.shareCount}</span>
          </motion.button>
        </div>

        <div className="text-xs text-gray-500 capitalize">
          {post.type.replace('_', ' ')}
        </div>
      </div>
    </motion.div>
  );
};

export default PostCard;
