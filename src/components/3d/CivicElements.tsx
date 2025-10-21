// React import not needed for TSX in modern setups
import { motion } from 'framer-motion';

const CivicElements = () => {
  return (
    <div className="block absolute top-0 right-0 w-1/3 h-[600px] md:h-[700px] lg:h-[800px] pointer-events-none overflow-visible z-50">
      {/* Enhanced Floating Traffic Light */}
      <motion.div
        className="absolute top-8 right-6 w-16 h-20 perspective-1000"
        animate={{ 
          y: [0, -20, 0],
          rotateY: [0, 5, 0],
          rotateX: [0, 2, 0]
        }}
        transition={{ 
          duration: 6,
          repeat: Infinity,
          ease: "easeInOut"
        }}
        whileHover={{ scale: 1.1, rotateY: 10 }}
      >
        <div className="w-full h-full bg-gradient-to-b from-gray-800 to-gray-900 rounded-lg border border-primary-500/30 shadow-2xl preserve-3d transform-gpu">
          {/* Traffic Light Body */}
          <div className="relative w-full h-full">
            {/* Red Light */}
            <motion.div 
              className="absolute top-2 left-1/2 transform -translate-x-1/2 w-4 h-4 bg-red-500 rounded-full shadow-lg"
              animate={{ 
                opacity: [1, 0.3, 1],
                boxShadow: [
                  '0 0 5px #ef4444',
                  '0 0 20px #ef4444, 0 0 30px #ef4444',
                  '0 0 5px #ef4444'
                ]
              }}
              transition={{ duration: 2, repeat: Infinity }}
            />
            
            {/* Yellow Light */}
            <motion.div 
              className="absolute top-8 left-1/2 transform -translate-x-1/2 w-4 h-4 bg-yellow-500 rounded-full shadow-lg"
              animate={{ 
                opacity: [0.3, 1, 0.3],
                boxShadow: [
                  '0 0 5px #eab308',
                  '0 0 20px #eab308, 0 0 30px #eab308',
                  '0 0 5px #eab308'
                ]
              }}
              transition={{ duration: 2, repeat: Infinity, delay: 0.7 }}
            />
            
            {/* Green Light */}
            <motion.div 
              className="absolute top-14 left-1/2 transform -translate-x-1/2 w-4 h-4 bg-green-500 rounded-full shadow-lg"
              animate={{ 
                opacity: [0.3, 1, 0.3],
                boxShadow: [
                  '0 0 5px #22c55e',
                  '0 0 20px #22c55e, 0 0 30px #22c55e',
                  '0 0 5px #22c55e'
                ]
              }}
              transition={{ duration: 2, repeat: Infinity, delay: 1.4 }}
            />
          </div>
          
          {/* Glow Effect */}
          <motion.div
            className="absolute inset-0 bg-gradient-to-b from-red-500/20 via-yellow-500/20 to-green-500/20 rounded-lg"
            animate={{ opacity: [0.3, 0.6, 0.3] }}
            transition={{ duration: 3, repeat: Infinity }}
          />
        </div>
      </motion.div>

      {/* Enhanced Floating Garbage Bin */}
      <motion.div
        className="absolute top-1/2 right-8 w-12 h-16 perspective-1000"
        animate={{ 
          y: [0, 15, 0],
          x: [0, 10, 0],
          rotateZ: [0, 2, 0]
        }}
        transition={{ 
          duration: 7,
          repeat: Infinity,
          ease: "easeInOut"
        }}
        whileHover={{ scale: 1.1, rotateY: 15 }}
      >
        <div className="w-full h-full bg-gradient-to-b from-gray-700 to-gray-900 rounded-lg border border-secondary-500/30 shadow-2xl preserve-3d transform-gpu relative overflow-hidden">
          {/* Bin Lid */}
          <div className="w-8 h-2 bg-gradient-to-r from-gray-600 to-gray-800 rounded-full mx-auto mt-1 shadow-inner"></div>
          
          {/* Fill Level Indicator */}
          <motion.div
            className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-secondary-500/60 to-secondary-400/40 rounded-b-lg"
            animate={{ height: ['20%', '60%', '20%'] }}
            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
          />
          
          {/* Overflow Particles */}
          {[...Array(5)].map((_, i) => (
            <motion.div
              key={i}
              className="absolute w-1 h-1 bg-secondary-400 rounded-full"
              style={{
                left: Math.random() * 10 + 1,
                top: -5
              }}
              animate={{
                y: [-5, -30, -5],
                opacity: [0, 1, 0],
                scale: [0.5, 1, 0.5]
              }}
              transition={{
                duration: 3,
                repeat: Infinity,
                delay: i * 0.3
              }}
            />
          ))}
          
          {/* Glow Effect */}
          <motion.div
            className="absolute inset-0 bg-secondary-500/10 rounded-lg"
            animate={{ opacity: [0.2, 0.4, 0.2] }}
            transition={{ duration: 2, repeat: Infinity }}
          />
        </div>
      </motion.div>

      {/* Enhanced Floating Street Lamp */}
      <motion.div
        className="absolute bottom-1/4 right-1/4 w-8 h-24 perspective-1000"
        animate={{ 
          rotate: [0, 3, 0],
          scale: [1, 1.05, 1],
          y: [0, -5, 0]
        }}
        transition={{ 
          duration: 8,
          repeat: Infinity,
          ease: "easeInOut"
        }}
        whileHover={{ scale: 1.2, rotateY: 20 }}
      >
        <div className="w-full h-full bg-gradient-to-b from-gray-800 to-gray-900 rounded-t-full border border-accent-500/30 shadow-2xl relative preserve-3d transform-gpu">
          {/* Lamp Post */}
          <div className="w-full h-full bg-gradient-to-b from-gray-700 to-gray-900 rounded-t-full"></div>
          
          {/* Light Bulb */}
          <motion.div 
            className="absolute -top-2 -left-2 w-12 h-6 bg-gradient-to-r from-yellow-400 via-orange-400 to-red-400 rounded-full"
            animate={{ 
              opacity: [0.7, 1, 0.7],
              scale: [1, 1.1, 1],
              boxShadow: [
                '0 0 10px #fbbf24',
                '0 0 30px #fbbf24, 0 0 50px #fbbf24',
                '0 0 10px #fbbf24'
              ]
            }}
            transition={{ duration: 3, repeat: Infinity }}
          />
          
          {/* Light Rays */}
          <motion.div
            className="absolute -top-4 -left-4 w-20 h-8 bg-gradient-to-r from-yellow-400/20 via-orange-400/30 to-red-400/20 rounded-full blur-sm"
            animate={{ 
              opacity: [0.3, 0.6, 0.3],
              scale: [1, 1.2, 1]
            }}
            transition={{ duration: 2, repeat: Infinity }}
          />
          
          {/* Energy Particles */}
          {[...Array(3)].map((_, i) => (
            <motion.div
              key={i}
              className="absolute w-0.5 h-0.5 bg-yellow-400 rounded-full"
              style={{
                left: Math.random() * 8,
                top: -8
              }}
              animate={{
                y: [-8, -20, -8],
                opacity: [0, 1, 0],
                scale: [0.5, 1, 0.5]
              }}
              transition={{
                duration: 2,
                repeat: Infinity,
                delay: i * 0.5
              }}
            />
          ))}
        </div>
      </motion.div>

      {/* Enhanced Floating Pothole Marker */}
      <motion.div
        className="absolute top-3/4 right-1/3 w-10 h-10 perspective-1000"
        animate={{ 
          y: [0, -10, 0],
          rotate: [0, 360],
          scale: [1, 1.1, 1]
        }}
        transition={{ 
          y: { duration: 4, repeat: Infinity, ease: "easeInOut" },
          rotate: { duration: 10, repeat: Infinity, ease: "linear" },
          scale: { duration: 2, repeat: Infinity, ease: "easeInOut" }
        }}
        whileHover={{ scale: 1.3, rotateY: 180 }}
      >
        <div className="w-full h-full bg-gradient-to-br from-accent-500 to-red-600 rounded-full border-2 border-white shadow-2xl flex items-center justify-center preserve-3d transform-gpu relative">
          <div className="w-6 h-6 border-2 border-white rounded-full flex items-center justify-center">
            <motion.div 
              className="w-2 h-2 bg-white rounded-full"
              animate={{ scale: [1, 1.2, 1] }}
              transition={{ duration: 1, repeat: Infinity }}
            />
          </div>
          
          {/* Warning pulse rings */}
          {[...Array(3)].map((_, i) => (
            <motion.div
              key={i}
              className="absolute inset-0 bg-accent-400 rounded-full"
              animate={{
                scale: [1, 2 + i * 0.5, 1],
                opacity: [0.8, 0, 0.8]
              }}
              transition={{
                duration: 2,
                repeat: Infinity,
                delay: i * 0.3
              }}
            />
          ))}
          
          {/* Danger particles */}
          {[...Array(4)].map((_, i) => (
            <motion.div
              key={i}
              className="absolute w-1 h-1 bg-red-500 rounded-full"
              style={{
                left: Math.random() * 8 + 1,
                top: Math.random() * 8 + 1
              }}
              animate={{
                scale: [0.5, 1, 0.5],
                opacity: [0.5, 1, 0.5]
              }}
              transition={{
                duration: 1.5,
                repeat: Infinity,
                delay: i * 0.2
              }}
            />
          ))}
        </div>
      </motion.div>

      {/* Enhanced Government Building */}
      <motion.div
        className="absolute bottom-10 right-1/2 transform translate-x-1/2 w-20 h-16 perspective-1000"
        animate={{ 
          scale: [1, 1.02, 1],
          y: [0, -2, 0]
        }}
        transition={{ 
          duration: 6,
          repeat: Infinity,
          ease: "easeInOut"
        }}
        whileHover={{ scale: 1.1, rotateY: 10 }}
      >
        <div className="w-full h-full bg-gradient-to-b from-gray-600 to-gray-800 border border-primary-500/30 shadow-2xl relative preserve-3d transform-gpu">
          {/* Building Structure */}
          <div className="w-full h-full bg-gradient-to-b from-gray-500 to-gray-700 rounded-t-lg"></div>
          
          {/* Pillars */}
          <div className="absolute top-4 left-1 w-1 h-8 bg-gradient-to-b from-gray-200 to-gray-400 shadow-inner"></div>
          <div className="absolute top-4 right-1 w-1 h-8 bg-gradient-to-b from-gray-200 to-gray-400 shadow-inner"></div>
          <div className="absolute top-4 left-1/2 transform -translate-x-1/2 w-1 h-8 bg-gradient-to-b from-gray-200 to-gray-400 shadow-inner"></div>
          
          {/* Roof */}
          <div className="absolute -top-2 left-0 right-0 h-2 bg-gradient-to-r from-primary-600 via-secondary-500 to-accent-500 rounded-t-lg"></div>
          
          {/* Indian Flag */}
          <motion.div
            className="absolute -top-4 right-2 w-3 h-2 bg-gradient-to-r from-orange-500 via-white to-green-500 rounded-sm shadow-lg"
            animate={{ 
              scaleX: [1, 0.8, 1],
              rotateZ: [0, 5, 0]
            }}
            transition={{ 
              duration: 3,
              repeat: Infinity,
              ease: "easeInOut"
            }}
          />
          
          {/* Windows */}
          <div className="absolute top-6 left-2 w-1 h-1 bg-yellow-300 rounded-sm"></div>
          <div className="absolute top-6 right-2 w-1 h-1 bg-yellow-300 rounded-sm"></div>
          <div className="absolute top-8 left-2 w-1 h-1 bg-yellow-300 rounded-sm"></div>
          <div className="absolute top-8 right-2 w-1 h-1 bg-yellow-300 rounded-sm"></div>
          
          {/* Glow Effect */}
          <motion.div
            className="absolute inset-0 bg-primary-500/10 rounded-t-lg"
            animate={{ opacity: [0.2, 0.4, 0.2] }}
            transition={{ duration: 4, repeat: Infinity }}
          />
        </div>
      </motion.div>

      {/* Smart City Hub */}
      <motion.div
        className="absolute top-1/3 right-1/4 w-14 h-14 perspective-1000"
        animate={{ 
          rotate: [0, 360],
          scale: [1, 1.05, 1]
        }}
        transition={{ 
          rotate: { duration: 20, repeat: Infinity, ease: "linear" },
          scale: { duration: 4, repeat: Infinity, ease: "easeInOut" }
        }}
        whileHover={{ scale: 1.2, rotateY: 180 }}
      >
        <div className="w-full h-full bg-gradient-to-br from-primary-500 to-secondary-500 rounded-full border-2 border-white shadow-2xl flex items-center justify-center preserve-3d transform-gpu relative">
          {/* Central Hub */}
          <div className="w-8 h-8 bg-gradient-to-br from-white/20 to-white/10 rounded-full flex items-center justify-center">
            <motion.div 
              className="w-4 h-4 bg-white rounded-full"
              animate={{ scale: [1, 1.2, 1] }}
              transition={{ duration: 2, repeat: Infinity }}
            />
          </div>
          
          {/* Connection Lines */}
          {[...Array(6)].map((_, i) => (
            <motion.div
              key={i}
              className="absolute w-0.5 h-6 bg-white/60 rounded-full"
              style={{
                transformOrigin: 'bottom center',
                transform: `rotate(${i * 60}deg)`,
                bottom: '2px'
              }}
              animate={{
                opacity: [0.3, 1, 0.3],
                scaleY: [0.5, 1, 0.5]
              }}
              transition={{
                duration: 2,
                repeat: Infinity,
                delay: i * 0.2
              }}
            />
          ))}
          
          {/* Data Particles */}
          {[...Array(8)].map((_, i) => (
            <motion.div
              key={i}
              className="absolute w-1 h-1 bg-white rounded-full"
              style={{
                left: Math.random() * 12 + 1,
                top: Math.random() * 12 + 1
              }}
              animate={{
                scale: [0.5, 1, 0.5],
                opacity: [0.5, 1, 0.5]
              }}
              transition={{
                duration: 1.5,
                repeat: Infinity,
                delay: i * 0.1
              }}
            />
          ))}
        </div>
      </motion.div>

      {/* Air Quality Monitor */}
      <motion.div
        className="absolute top-2/3 right-1/3 w-12 h-12 perspective-1000"
        animate={{ 
          y: [0, -8, 0],
          rotate: [0, 5, 0]
        }}
        transition={{ 
          duration: 5,
          repeat: Infinity,
          ease: "easeInOut"
        }}
        whileHover={{ scale: 1.15, rotateY: 15 }}
      >
        <div className="w-full h-full bg-gradient-to-br from-green-500 to-blue-500 rounded-lg border border-white/30 shadow-2xl preserve-3d transform-gpu relative">
          {/* Monitor Screen */}
          <div className="absolute top-1 left-1 right-1 bottom-1 bg-gradient-to-br from-green-400/80 to-blue-400/80 rounded-md flex items-center justify-center">
            <motion.div 
              className="w-6 h-6 bg-white/20 rounded-full flex items-center justify-center"
              animate={{ 
                scale: [1, 1.1, 1],
                opacity: [0.7, 1, 0.7]
              }}
              transition={{ duration: 2, repeat: Infinity }}
            >
              <div className="w-2 h-2 bg-white rounded-full"></div>
            </motion.div>
          </div>
          
          {/* Status Indicators */}
          <div className="absolute -top-1 -right-1 w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
          <div className="absolute -bottom-1 -left-1 w-2 h-2 bg-blue-400 rounded-full animate-pulse" style={{ animationDelay: '0.5s' }}></div>
          
          {/* Data Streams */}
          {[...Array(4)].map((_, i) => (
            <motion.div
              key={i}
              className="absolute w-0.5 h-8 bg-gradient-to-t from-green-400 to-blue-400 rounded-full"
              style={{
                left: Math.random() * 10 + 1,
                top: -8
              }}
              animate={{
                y: [-8, -20, -8],
                opacity: [0, 1, 0]
              }}
              transition={{
                duration: 2,
                repeat: Infinity,
                delay: i * 0.3
              }}
            />
          ))}
        </div>
      </motion.div>
    </div>
  );
};

export default CivicElements;