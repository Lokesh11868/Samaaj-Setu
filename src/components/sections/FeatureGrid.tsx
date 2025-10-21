import React from 'react';
import { motion } from 'framer-motion';
import { 
  Zap, 
  Brain, 
  Users, 
  MapPin, 
  Camera, 
  Globe, 
  Shield, 
  BarChart3,
  Award,
  Clock,
  MessageSquare,
  Smartphone
} from 'lucide-react';
import { GlassCard } from '../ui/GlassCard';

const FeatureGrid = () => {
  const features = [
    {
      icon: Brain,
      title: 'AI-Powered Classification',
      description: 'Advanced machine learning automatically categorizes and prioritizes civic issues for efficient resolution',
      color: 'from-blue-500 to-cyan-500'
    },
    {
      icon: MapPin,
      title: 'Smart Geolocation',
      description: 'Precise GPS tracking with IoT sensor integration for accurate issue location and automated detection',
      color: 'from-purple-500 to-pink-500'
    },
    {
      icon: Users,
      title: 'Community Engagement',
      description: 'Gamified platform encouraging citizen participation through voting, discussions, and collaborative solutions',
      color: 'from-green-500 to-blue-500'
    },
    {
      icon: Camera,
      title: 'Visual Issue Analysis',
      description: 'Computer vision technology analyzes uploaded images to assess severity and suggest appropriate actions',
      color: 'from-orange-500 to-red-500'
    },
    {
      icon: BarChart3,
      title: 'Real-Time Analytics',
      description: 'Comprehensive dashboards with predictive insights for data-driven municipal decision making',
      color: 'from-indigo-500 to-purple-500'
    },
    {
      icon: Globe,
      title: 'Multilingual Support',
      description: 'Full support for 22+ Indian languages with voice recognition and regional dialect understanding',
      color: 'from-teal-500 to-green-500'
    },
    {
      icon: Shield,
      title: 'Transparent Governance',
      description: 'Public accountability through open data, budget tracking, and government performance metrics',
      color: 'from-cyan-500 to-blue-500'
    },
    {
      icon: Zap,
      title: 'IoT Integration',
      description: 'Connected smart city sensors for automated issue detection and preventive maintenance alerts',
      color: 'from-yellow-500 to-orange-500'
    },
    {
      icon: Award,
      title: 'Gamification System',
      description: 'Points, badges, and rewards system motivating continued citizen participation and community building',
      color: 'from-pink-500 to-rose-500'
    },
    {
      icon: Clock,
      title: 'Real-Time Tracking',
      description: 'Live status updates and timeline tracking for complete transparency in issue resolution process',
      color: 'from-emerald-500 to-teal-500'
    },
    {
      icon: MessageSquare,
      title: 'AI Assistant',
      description: '24/7 multilingual chatbot providing instant support and guidance for civic services and procedures',
      color: 'from-violet-500 to-purple-500'
    },
    {
      icon: Smartphone,
      title: 'Mobile-First Design',
      description: 'Progressive web app with native mobile features, offline capabilities, and seamless cross-platform experience',
      color: 'from-blue-500 to-indigo-500'
    }
  ];

  return (
    <section className="py-24 px-6">
      <div className="container mx-auto">
        <motion.h2 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          className="text-4xl md:text-5xl font-bold text-center mb-16 bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent"
        >
          Cutting-Edge Features
        </motion.h2>
        
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {features.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 50 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <GlassCard hoverable className="h-full group cursor-pointer">
                  <div className="flex flex-col h-full">
                    <div className={`w-16 h-16 mb-6 bg-gradient-to-br ${feature.color} rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300 shadow-lg`}>
                      <Icon className="w-8 h-8 text-white" />
                    </div>
                    
                    <h3 className="text-xl font-semibold mb-4 text-white group-hover:text-blue-300 transition-colors">
                      {feature.title}
                    </h3>
                    
                    <p className="text-gray-300 leading-relaxed flex-grow group-hover:text-gray-200 transition-colors">
                      {feature.description}
                    </p>
                    
                    <motion.div 
                      className="mt-6 w-12 h-0.5 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full group-hover:w-full transition-all duration-500"
                    />
                  </div>
                </GlassCard>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default FeatureGrid;