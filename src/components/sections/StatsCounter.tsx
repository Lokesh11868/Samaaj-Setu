import React from 'react';
import { motion } from 'framer-motion';

const StatsCounter = () => {
  const stats = [
    { number: '+50K', label: 'ISSUES RESOLVED SINCE 2024', color: 'from-blue-400 to-cyan-400' },
    { number: '+25K', label: 'ACTIVE CITIZENS', color: 'from-purple-400 to-pink-400' },
    { number: '+100', label: 'SMART CITIES CONNECTED', color: 'from-green-400 to-blue-400' }
  ];

  return (
    <section className="py-24 px-6">
      <div className="container mx-auto">
        <div className="grid md:grid-cols-3 gap-8">
          {stats.map((stat, index) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 50, scale: 0.8 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ delay: index * 0.2, duration: 0.8 }}
              className="text-center group"
            >
              <motion.div
                whileHover={{ scale: 1.05 }}
                className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-8 mb-4 group-hover:bg-white/10 transition-all duration-300"
              >
                <motion.div
                  initial={{ scale: 0 }}
                  whileInView={{ scale: 1 }}
                  transition={{ delay: index * 0.2 + 0.3, type: "spring", stiffness: 200 }}
                  className={`text-6xl md:text-7xl font-bold mb-4 bg-gradient-to-r ${stat.color} bg-clip-text text-transparent`}
                >
                  {stat.number}
                </motion.div>
                <p className="text-gray-300 font-medium text-sm tracking-wide uppercase">
                  {stat.label}
                </p>
              </motion.div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default StatsCounter;