import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Globe, Check } from 'lucide-react';
import { languages, setLanguage } from '../../utils/i18n';
import { useStore } from '../../store/useStore';

interface LanguageSwitcherProps {
  className?: string;
}

const LanguageSwitcher: React.FC<LanguageSwitcherProps> = ({ className = '' }) => {
  const [isOpen, setIsOpen] = useState(false);
  const currentLang = useStore((s) => s.language);
  const setLangStore = useStore((s) => s.setLanguage);

  const handleLanguageChange = (langCode: string) => {
    setLangStore(langCode);     // reactive across app via Zustand
    setLanguage(langCode);      // persist + document.lang + broadcast event
    setIsOpen(false);
  };

  const getFlag = (code: string) => {
    const flags: Record<string, string> = {
      en: '🇺🇸',
      hi: '🇮🇳',
      bn: '🇧🇩',
      te: '🇮🇳',
      mr: '🇮🇳',
      ta: '🇮🇳',
      gu: '🇮🇳',
      kn: '🇮🇳',
      ml: '🇮🇳',
      pa: '🇮🇳'
    };
    return flags[code] || '🌐';
  };

  return (
    <div className={`relative ${className}`}>
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center space-x-2 px-3 py-2 bg-white/10 hover:bg-white/20 rounded-lg transition-all duration-300 border border-white/20"
      >
        <Globe className="w-4 h-4 text-white" />
        <span className="text-white text-sm font-medium">
          {getFlag(currentLang)} {languages[currentLang as keyof typeof languages]}
        </span>
      </motion.button>

      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-10"
              onClick={() => setIsOpen(false)}
            />
            
            {/* Dropdown */}
            <motion.div
              initial={{ opacity: 0, y: -10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.95 }}
              transition={{ duration: 0.2 }}
              className="absolute top-full right-0 mt-2 w-64 glass-card border border-white/20 z-20"
            >
              <div className="p-2">
                <div className="text-xs text-gray-400 mb-2 px-2">Select Language</div>
                <div className="space-y-1">
                  {Object.entries(languages).map(([code, name]) => (
                    <motion.button
                      key={code}
                      whileHover={{ backgroundColor: 'rgba(255, 255, 255, 0.1)' }}
                      onClick={() => handleLanguageChange(code)}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-lg transition-all duration-200 ${
                        currentLang === code ? 'bg-primary-500/20 text-primary-400' : 'text-white hover:bg-white/10'
                      }`}
                    >
                      <div className="flex items-center space-x-3">
                        <span className="text-lg">{getFlag(code)}</span>
                        <span className="font-medium">{name}</span>
                      </div>
                      {currentLang === code && (
                        <motion.div
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          className="w-4 h-4 bg-primary-500 rounded-full flex items-center justify-center"
                        >
                          <Check className="w-2 h-2 text-white" />
                        </motion.div>
                      )}
                    </motion.button>
                  ))}
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};

export default LanguageSwitcher;
