import { motion } from 'framer-motion';
import { Camera, Users, Zap, CheckCircle, Award, TrendingUp } from 'lucide-react';
import { GlassCard } from '../components/ui/GlassCard';
import Hero from '../components/sections/Hero';
import StatsCounter from '../components/sections/StatsCounter';
import FeatureGrid from '../components/sections/FeatureGrid';

const Home = () => {
  return (
    <div className="relative">
      {/* Hero Section */}
      <Hero />

      {/* Stats Counter */}
      <StatsCounter />

      {/* Feature Grid */}
      <FeatureGrid />

      {/* How It Works Section */}
      <section className="py-24 px-6">
        <div className="container mx-auto">
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-4xl font-bold text-center mb-16 bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent"
          >
            How It Works
          </motion.h2>

          <div className="grid md:grid-cols-4 gap-8">
            {[
              {
                step: '01',
                icon: Camera,
                title: 'Report Issue',
                description: 'Take a photo and describe the civic issue you encountered',
              },
              {
                step: '02',
                icon: Zap,
                title: 'AI Analysis',
                description: 'Our AI analyzes and categorizes the issue automatically',
              },
              {
                step: '03',
                icon: Users,
                title: 'Community Action',
                description: 'Citizens vote and discuss solutions while authorities are notified',
              },
              {
                step: '04',
                icon: CheckCircle,
                title: 'Resolution',
                description: 'Track progress in real-time until the issue is resolved',
              },
            ].map((step, index) => {
              const Icon = step.icon;
              return (
                <motion.div
                  key={step.step}
                  initial={{ opacity: 0, y: 50 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  viewport={{ once: true }}
                  className="relative"
                >
                  <GlassCard className="text-center h-full">
                    <div className="text-6xl font-bold text-blue-500/30 mb-4">
                      {step.step}
                    </div>
                    <div className="w-16 h-16 mx-auto mb-6 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                      <Icon className="w-8 h-8 text-white" />
                    </div>
                    <h3 className="text-xl font-semibold mb-3 text-white">
                      {step.title}
                    </h3>
                    <p className="text-gray-300 text-sm leading-relaxed">
                      {step.description}
                    </p>
                  </GlassCard>

                  {index < 3 && (
                    <div className="hidden md:block absolute top-1/2 -right-4 w-8 h-0.5 bg-gradient-to-r from-blue-500 to-purple-500" />
                  )}
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Impact Section */}
      <section className="py-24 px-6">
        <div className="container mx-auto">
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-4xl font-bold text-center mb-16 bg-gradient-to-r from-green-400 to-blue-400 bg-clip-text text-transparent"
          >
            Making a Real Impact
          </motion.h2>

          <div className="grid lg:grid-cols-3 gap-8">
            {[
              {
                icon: TrendingUp,
                title: 'Faster Resolution',
                stat: '70%',
                description:
                  'Faster issue resolution through AI-powered routing and community engagement',
              },
              {
                icon: Users,
                title: 'Citizen Participation',
                stat: '5x',
                description:
                  'Increased citizen participation in local governance and community building',
              },
              {
                icon: Award,
                title: 'Satisfaction Rate',
                stat: '95%',
                description:
                  'User satisfaction rate with transparent and efficient civic services',
              },
            ].map((impact, index) => {
              const Icon = impact.icon;
              return (
                <motion.div
                  key={impact.title}
                  initial={{ opacity: 0, scale: 0.8 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  transition={{ delay: index * 0.1 }}
                  viewport={{ once: true }}
                >
                  <GlassCard className="text-center border border-green-500/40 shadow-lg shadow-green-500/20">
                    <div className="w-20 h-20 mx-auto mb-6 bg-gradient-to-br from-green-500 to-blue-600 rounded-full flex items-center justify-center">
                      <Icon className="w-10 h-10 text-white" />
                    </div>
                    <div className="text-4xl font-bold text-green-400 mb-2">
                      {impact.stat}
                    </div>
                    <h3 className="text-xl font-semibold mb-4 text-white">
                      {impact.title}
                    </h3>
                    <p className="text-gray-300 leading-relaxed">
                      {impact.description}
                    </p>
                  </GlassCard>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 px-6">
        <div className="container mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="max-w-3xl mx-auto"
          >
            <h2 className="text-5xl font-bold mb-6 bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
              Ready to Transform Your City?
            </h2>
            <p className="text-xl text-gray-300 mb-12 leading-relaxed">
              Join thousands of citizens already making a difference in their communities through smart civic engagement
            </p>

            <div className="flex flex-col sm:flex-row gap-6 justify-center">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 px-8 py-4 rounded-xl font-semibold text-lg transition-all duration-300 shadow-2xl"
              >
                Start Reporting Issues
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="border-2 border-blue-500/50 hover:border-blue-400 px-8 py-4 rounded-xl font-semibold text-lg transition-all duration-300 hover:bg-blue-500/10"
              >
                Join Community
              </motion.button>
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  );
};

export default Home;
