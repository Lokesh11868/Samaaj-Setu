import { motion } from 'framer-motion';
import { useT } from '../../utils/i18n';
import CivicThreeGlobe from '../3d/CivicThreeGlobe';
import { ArrowRight, Play } from 'lucide-react';

const Hero = () => {

  // Feature cards removed as requested

  const t = useT();

  return (
    <section className="min-h-screen flex items-center pt-32 md:pt-40 pl-8 md:pl-12 lg:pl-20 xl:pl-28 pr-6 lg:pr-20 relative overflow-hidden">
      <div className="container mx-auto relative z-10">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-12">
          <motion.div
            className="lg:w-1/2 text-left -mt-4 md:-mt-8 lg:-mt-10 xl:-mt-12"
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6 }}
          >
            <motion.h1
              className="text-4xl md:text-6xl lg:text-7xl font-extrabold mb-10 md:mb-12 leading-tight font-headline"
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
            >
              <span className="bg-gradient-to-r from-white via-primary-200 to-white bg-clip-text text-transparent">
                {t('heroTitle')}
              </span>
            </motion.h1>

            <motion.p
              className="text-xl md:text-2xl text-gray-300 mb-10 max-w-3xl leading-relaxed"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
            >
              {t('heroSubtitle')}
            </motion.p>

            {/* Stats removed as requested */}

            {/* CTAs above cutting-edge features */}
            <div className="flex flex-col sm:flex-row flex-wrap gap-4 sm:gap-6 justify-start mb-10">
              <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} className="bg-gradient-to-r from-blue-500 to-purple-600 text-white px-8 py-4 text-lg rounded-xl flex items-center gap-3 justify-center group shadow-lg">
                {t('joinMovement')}
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </motion.button>
              <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} className="bg-white/10 backdrop-blur-sm text-white px-8 py-4 text-lg rounded-xl flex items-center gap-3 justify-center group border border-white/20 hover:border-white/40 transition-colors">
                <Play className="w-5 h-5" />
                {t('viewTransparencyData')}
              </motion.button>
            </div>

            {/* Cutting-edge features removed as requested */}

            {/* CTAs moved above features */}
          </motion.div>

          {/* Right column: Civic Globe */}
          <motion.div
            className="hidden lg:flex lg:w-1/2 relative justify-center items-center"
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="relative w-full h-[460px]">
              <CivicThreeGlobe />
            </div>
          </motion.div>
        </div>
      </div>

    </section>
  );
};

export default Hero;