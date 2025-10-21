import React from 'react';
import { motion } from 'framer-motion';

interface GlassCardProps {
  children: React.ReactNode;
  className?: string;
  neonBorder?: boolean;
  hoverable?: boolean;
}

export const GlassCard: React.FC<GlassCardProps> = ({ 
  children, 
  className = '', 
  neonBorder = false,
  hoverable = true 
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={hoverable ? { scale: 1.02, y: -5 } : {}}
      className={`
        relative backdrop-blur-xl rounded-2xl shadow-2xl overflow-hidden
        bg-white/10 border-white/20 dark:bg-white/10 dark:border-white/20
        light:bg-black/5 light:border-gray-300/50
        border
        ${neonBorder ? 'border-blue-500/50 shadow-blue-500/25' : ''}
        ${className}
      `}
    >
      {neonBorder && (
        <div className="absolute inset-0 bg-gradient-to-r from-blue-500/10 via-purple-500/10 to-pink-500/10 rounded-2xl" />
      )}
      <div className="relative z-10 p-6">
        {children}
      </div>
    </motion.div>
  );
};