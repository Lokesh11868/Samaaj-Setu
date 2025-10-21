 
import { motion } from 'framer-motion';
import Leaderboard from '../components/gamification/Leaderboard';
import { useT } from '../utils/i18n';

const LeaderboardPage: React.FC = () => {
  const t = useT();
  return (
    <div className="min-h-screen pt-20 px-6">
      <div className="container mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent mb-4 font-display">
            {t('leaderboardTitlePage')}
          </h1>
          <p className="text-gray-400 text-lg">
            {t('leaderboardSubtitle')}
          </p>
        </motion.div>
        
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
        >
          <Leaderboard />
        </motion.div>
      </div>
    </div>
  );
};

export default LeaderboardPage;
