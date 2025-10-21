import React from 'react';
import { motion } from 'framer-motion';
import { 
  Calendar, 
  MapPin, 
  Users, 
  Award,
  User,
  CheckCircle,
  AlertCircle
} from 'lucide-react';
import { format, isAfter, isBefore } from 'date-fns';

interface EventCardProps {
  event: {
    _id: string;
    title: string;
    description: string;
    organizer: {
      _id: string;
      name: string;
      avatar?: string;
    };
    category: string;
    type: string;
    startDate: string;
    endDate: string;
    location: {
      address: string;
      city: string;
    };
    maxParticipants: number;
    participantCount: number;
    availableSpots: number;
    isParticipant: boolean;
    canJoin: boolean;
    rewards?: {
      points: number;
      certificates: boolean;
    };
    images?: Array<{ url: string; isPrimary: boolean }>;
    tags: string[];
  };
  onJoin: (eventId: string) => void;
  onLeave: (eventId: string) => void;
  onEventClick: (eventId: string) => void;
}

const EventCard: React.FC<EventCardProps> = ({
  event,
  onJoin,
  onLeave,
  onEventClick
}) => {
  const getCategoryIcon = (category: string) => {
    const icons: { [key: string]: string } = {
      cleanup_drive: '🧹',
      tree_plantation: '🌳',
      awareness_campaign: '📢',
      skill_workshop: '🎓',
      community_meeting: '🤝',
      fundraising: '💰',
      river_cleaning: '🌊',
      waste_segregation: '♻️',
      traffic_management: '🚦',
      other: '📅'
    };
    return icons[category] || '📅';
  };

  const getEventStatus = () => {
    const now = new Date();
    const startDate = new Date(event.startDate);
    const endDate = new Date(event.endDate);

    if (isBefore(now, startDate)) {
      return { status: 'upcoming', color: 'text-blue-400', label: 'Upcoming' };
    } else if (isAfter(now, startDate) && isBefore(now, endDate)) {
      return { status: 'ongoing', color: 'text-green-400', label: 'Ongoing' };
    } else {
      return { status: 'completed', color: 'text-gray-400', label: 'Completed' };
    }
  };

  const eventStatus = getEventStatus();
  const progressPercentage = (event.participantCount / event.maxParticipants) * 100;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-gray-900/50 backdrop-blur-sm border border-white/20 rounded-2xl p-6 hover:border-blue-500/50 transition-all cursor-pointer"
      onClick={() => onEventClick(event._id)}
    >
      {/* Event Image */}
      {(() => {
        console.log('Event data for', event.title, ':', {
          hasImages: !!(event.images && event.images.length > 0),
          images: event.images,
          imagesLength: event.images?.length
        });
        
        return event.images && event.images.length > 0 ? (
          <div className="mb-4 rounded-xl overflow-hidden">
            <img
              src={`http://localhost:5000${event.images.find(img => img.isPrimary)?.url || event.images[0].url}`}
              alt={event.title}
              className="w-full h-32 object-cover"
              onLoad={() => console.log('✅ Image loaded successfully for:', event.title)}
              onError={(e) => {
                console.error('❌ Image failed to load for:', event.title);
                console.error('Image URL was:', `http://localhost:5000${event.images?.find(img => img.isPrimary)?.url || event.images?.[0]?.url}`);
                console.error('Error:', e);
                // Hide the image container if it fails to load
                (e.target as HTMLElement).parentElement!.style.display = 'none';
              }}
            />
          </div>
        ) : (
          // Placeholder for events without images
          <div className="mb-4 rounded-xl overflow-hidden bg-gradient-to-br from-gray-700 to-gray-800 h-32 flex items-center justify-center">
            <div className="text-center text-gray-400">
              <Calendar className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">No image available</p>
            </div>
          </div>
        );
      })()}

      {/* Event Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <div className="flex items-center space-x-2 mb-2">
            <span className="text-2xl">{getCategoryIcon(event.category)}</span>
            <span className={`text-sm font-medium px-2 py-1 rounded-full ${eventStatus.color} bg-current/10`}>
              {eventStatus.label}
            </span>
          </div>
          <h3 className="text-lg font-semibold text-white mb-2 line-clamp-2">
            {event.title}
          </h3>
          <p className="text-gray-300 text-sm line-clamp-2 mb-3">
            {event.description}
          </p>
        </div>
      </div>

      {/* Event Details */}
      <div className="space-y-3 mb-4">
        {/* Date & Time */}
        <div className="flex items-center space-x-2 text-sm text-gray-400">
          <Calendar className="w-4 h-4" />
          <span>
            {format(new Date(event.startDate), 'MMM dd, yyyy')} at{' '}
            {format(new Date(event.startDate), 'HH:mm')}
          </span>
        </div>

        {/* Location */}
        <div className="flex items-center space-x-2 text-sm text-gray-400">
          <MapPin className="w-4 h-4" />
          <span className="line-clamp-1">{event.location.address}, {event.location.city}</span>
        </div>

        {/* Organizer */}
        <div className="flex items-center space-x-2 text-sm text-gray-400">
          <User className="w-4 h-4" />
          <span>Organized by {event.organizer.name}</span>
        </div>

        {/* Rewards */}
        {event.rewards && (event.rewards.points > 0 || event.rewards.certificates) && (
          <div className="flex items-center space-x-2 text-sm text-yellow-400">
            <Award className="w-4 h-4" />
            <span>
              {event.rewards.points > 0 && `+${event.rewards.points} points`}
              {event.rewards.points > 0 && event.rewards.certificates && ', '}
              {event.rewards.certificates && 'Certificate'}
            </span>
          </div>
        )}
      </div>

      {/* Participation Progress */}
      <div className="mb-4">
        <div className="flex justify-between text-sm text-gray-400 mb-2">
          <span>Participants: {event.participantCount}/{event.maxParticipants}</span>
          <span>{Math.round(progressPercentage)}% full</span>
        </div>
        <div className="w-full bg-gray-700 rounded-full h-2">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${progressPercentage}%` }}
            className="bg-gradient-to-r from-blue-500 to-green-500 h-2 rounded-full"
            transition={{ duration: 1 }}
          />
        </div>
      </div>

      {/* Tags */}
      {event.tags && event.tags.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-4">
          {event.tags.slice(0, 3).map((tag, index) => (
            <span
              key={index}
              className="px-2 py-1 bg-green-500/20 text-green-300 rounded-full text-xs font-medium"
            >
              #{tag}
            </span>
          ))}
          {event.tags.length > 3 && (
            <span className="px-2 py-1 bg-gray-500/20 text-gray-400 rounded-full text-xs">
              +{event.tags.length - 3}
            </span>
          )}
        </div>
      )}

      {/* Action Button */}
      <div className="pt-4 border-t border-white/10">
        {event.isParticipant ? (
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={(e) => {
              e.stopPropagation();
              onLeave(event._id);
            }}
            className="w-full bg-gray-600 hover:bg-gray-700 text-white py-3 rounded-xl font-semibold transition-colors flex items-center justify-center space-x-2"
          >
            <CheckCircle className="w-5 h-5" />
            <span>Joined - Click to Leave</span>
          </motion.button>
        ) : event.canJoin && event.availableSpots > 0 ? (
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={(e) => {
              e.stopPropagation();
              onJoin(event._id);
            }}
            className="w-full bg-gradient-to-r from-green-500 to-blue-500 hover:from-green-600 hover:to-blue-600 text-white py-3 rounded-xl font-semibold transition-all flex items-center justify-center space-x-2"
          >
            <Users className="w-5 h-5" />
            <span>Join Event ({event.availableSpots} spots left)</span>
          </motion.button>
        ) : event.availableSpots === 0 ? (
          <div className="w-full bg-gray-700 text-gray-400 py-3 rounded-xl font-semibold text-center flex items-center justify-center space-x-2">
            <AlertCircle className="w-5 h-5" />
            <span>Event Full</span>
          </div>
        ) : (
          <div className="w-full bg-gray-700 text-gray-400 py-3 rounded-xl font-semibold text-center">
            Registration Closed
          </div>
        )}
      </div>
    </motion.div>
  );
};

export default EventCard;
