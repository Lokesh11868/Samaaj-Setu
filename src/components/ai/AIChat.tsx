import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Send, 
  Mic, 
  MicOff, 
  Bot, 
  User, 
  Volume2, 
  VolumeX,
  Languages,
  Zap,
  Brain
} from 'lucide-react';
import { useStore } from '../../store/useStore';
import { apiFetch } from '../../utils/api';

interface Message {
  id: string;
  type: 'user' | 'ai';
  content: string;
  timestamp: Date;
  language?: string;
  isVoice?: boolean;
}

interface AIChatProps {
  className?: string;
}

const AIChat: React.FC<AIChatProps> = ({ className = '' }) => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      type: 'ai',
      content: 'Hey there! I\'m your friendly civic assistant. I\'m here to help you with any community issues, municipal services, or just chat about making our city better. What\'s on your mind today?',
      timestamp: new Date(),
      language: 'en'
    }
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [currentSpokenMessageId, setCurrentSpokenMessageId] = useState<string | null>(null);
  const [selectedLanguage, setSelectedLanguage] = useState('en');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { user, addPoints } = useStore();

  const languages = [
    { code: 'en', name: 'English', flag: '🇺🇸' },
    { code: 'hi', name: 'हिन्दी', flag: '🇮🇳' },
    { code: 'bn', name: 'বাংলা', flag: '🇧🇩' },
    { code: 'te', name: 'తెలుగు', flag: '🇮🇳' },
    { code: 'mr', name: 'मराठी', flag: '🇮🇳' },
    { code: 'ta', name: 'தமிழ்', flag: '🇮🇳' },
    { code: 'gu', name: 'ગુજરાતી', flag: '🇮🇳' },
    { code: 'kn', name: 'ಕನ್ನಡ', flag: '🇮🇳' },
    { code: 'ml', name: 'മലയാളം', flag: '🇮🇳' },
    { code: 'pa', name: 'ਪੰਜਾਬੀ', flag: '🇮🇳' }
  ];

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Stop speech synthesis on component unmount
  useEffect(() => {
    return () => {
      window.speechSynthesis.cancel();
    };
  }, []);

  const getAIResponse = async (userMessage: string, lang: string): Promise<string> => {
    setIsTyping(true);
    try {
      const res = await apiFetch<any>('/api/ai/chat', {
        method: 'POST',
        body: JSON.stringify({ 
          message: userMessage,
          language: lang,
          context: { 
            userId: user?.id, 
            userName: user?.name || user?.email?.split('@')[0] || 'there',
            previousMessages: messages.slice(-5).map(m => ({
              type: m.type,
              content: m.content,
              timestamp: m.timestamp
            }))
          }
        }),
      });
      
      // Handle different response structures
      if (res?.data?.response?.response) {
        return res.data.response.response;
      } else if (res?.data?.response) {
        return res.data.response;
      } else if (res?.response) {
        return res.response;
      } else if (res?.data) {
        return typeof res.data === 'string' ? res.data : JSON.stringify(res.data);
      }
      
      throw new Error('Invalid response structure');
    } catch (error) {
      console.error('AI chat error:', error);
      // Fallback to simple responses
      const lowerMessage = userMessage.toLowerCase();
      
      if (lowerMessage.includes('report') || lowerMessage.includes('issue')) {
        return "I can help you report issues. What problem do you need to report?";
      }
      if (lowerMessage.includes('road') || lowerMessage.includes('pothole')) {
        return "Road issue noted. Please provide the location and details.";
      }
      if (lowerMessage.includes('water') || lowerMessage.includes('leak')) {
        return "Water issue reported. Where is this happening?";
      }
      if (lowerMessage.includes('garbage') || lowerMessage.includes('waste')) {
        return "Waste management issue. Please specify the location.";
      }
      if (lowerMessage.includes('light')) {
        return "Street light issue. Which area needs attention?";
      }
      if (lowerMessage.includes('help')) {
        return "I help with civic issues, tracking, and municipal services. What do you need?";
      }
      
      return "I'm here to help with civic issues. What can I assist you with?";
    } finally {
      setIsTyping(false);
    }
  };

  const handleSendMessage = async () => {
    if (!inputMessage.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      type: 'user',
      content: inputMessage,
      timestamp: new Date(),
      language: selectedLanguage
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');

    // Award points for interaction
    addPoints(2);

    // Get AI response
    const aiResponse = await getAIResponse(inputMessage, selectedLanguage);
    
    const aiMessage: Message = {
      id: (Date.now() + 1).toString(),
      type: 'ai',
      content: aiResponse,
      timestamp: new Date(),
      language: selectedLanguage
    };

    setMessages(prev => [...prev, aiMessage]);
    setIsTyping(false);
  };

  const handleVoiceInput = () => {
    if (!isListening) {
      setIsListening(true);
      // Simulate voice input for demo
      setTimeout(() => {
        setInputMessage("I want to report a pothole on Main Street");
        setIsListening(false);
      }, 2000);
    } else {
      setIsListening(false);
    }
  };

  const handleVoiceOutput = (message: Message) => {
    if (currentSpokenMessageId === message.id && isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      setCurrentSpokenMessageId(null);
      return;
    }

    window.speechSynthesis.cancel(); // Stop any currently playing speech

    const utterance = new SpeechSynthesisUtterance(message.content);
    if (message.language) {
      utterance.lang = message.language;
    }

    utterance.onstart = () => {
      setIsSpeaking(true);
      setCurrentSpokenMessageId(message.id);
    };

    utterance.onend = () => {
      setIsSpeaking(false);
      setCurrentSpokenMessageId(null);
    };

    utterance.onerror = () => {
      setIsSpeaking(false);
      setCurrentSpokenMessageId(null);
      console.error('Speech synthesis error');
    };

    window.speechSynthesis.speak(utterance);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <div className={`flex flex-col h-full bg-gradient-to-br from-dark-900 to-dark-800 ${className}`}>
      {/* Header */}
      <div className="glass-card rounded-t-2xl border-b border-white/10 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-r from-primary-500 to-secondary-500 rounded-full flex items-center justify-center">
              <Bot className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-white">AI Civic Assistant</h3>
              <p className="text-sm text-gray-400">Available 24/7 • Multilingual Support</p>
            </div>
          </div>
          
          <div className="flex items-center space-x-2">
            <div className="relative">
              <select
                value={selectedLanguage}
                onChange={(e) => setSelectedLanguage(e.target.value)}
                className="bg-dark-700 border border-white/20 rounded-lg px-3 py-1 text-white text-sm focus:outline-none focus:border-primary-500"
              >
                {languages.map(lang => (
                  <option key={lang.code} value={lang.code}>
                    {lang.flag} {lang.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        <AnimatePresence>
          {messages.map((message) => (
            <motion.div
              key={message.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div className={`flex items-start space-x-3 max-w-xs lg:max-w-md ${message.type === 'user' ? 'flex-row-reverse space-x-reverse' : ''}`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                  message.type === 'user' 
                    ? 'bg-gradient-to-r from-accent-500 to-accent-600' 
                    : 'bg-gradient-to-r from-primary-500 to-secondary-500'
                }`}>
                  {message.type === 'user' ? (
                    <User className="w-4 h-4 text-white" />
                  ) : (
                    <Bot className="w-4 h-4 text-white" />
                  )}
                </div>
                
                <div className={`glass-card p-3 ${
                  message.type === 'user' 
                    ? 'bg-gradient-to-r from-accent-500/20 to-accent-600/20 border-accent-500/30' 
                    : 'bg-white/5 border-white/10'
                }`}>
                  <p className="text-white text-sm whitespace-pre-wrap">{message.content}</p>
                  <div className="flex items-center justify-between mt-2">
                    <span className="text-xs text-gray-400">
                      {message.timestamp.toLocaleTimeString()}
                    </span>
                    {message.type === 'ai' && (
                      <button
                        onClick={() => handleVoiceOutput(message)}
                        className="text-gray-400 hover:text-primary-400 transition-colors"
                      >
                        {isSpeaking && currentSpokenMessageId === message.id ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {isTyping && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex justify-start"
          >
            <div className="flex items-start space-x-3">
              <div className="w-8 h-8 bg-gradient-to-r from-primary-500 to-secondary-500 rounded-full flex items-center justify-center">
                <Bot className="w-4 h-4 text-white" />
              </div>
              <div className="glass-card p-3">
                <div className="flex items-center space-x-2">
                  <div className="flex space-x-1">
                    <motion.div
                      className="w-2 h-2 bg-primary-400 rounded-full"
                      animate={{ scale: [1, 1.2, 1] }}
                      transition={{ duration: 0.6, repeat: Infinity, delay: 0 }}
                    />
                    <motion.div
                      className="w-2 h-2 bg-primary-400 rounded-full"
                      animate={{ scale: [1, 1.2, 1] }}
                      transition={{ duration: 0.6, repeat: Infinity, delay: 0.2 }}
                    />
                    <motion.div
                      className="w-2 h-2 bg-primary-400 rounded-full"
                      animate={{ scale: [1, 1.2, 1] }}
                      transition={{ duration: 0.6, repeat: Infinity, delay: 0.4 }}
                    />
                  </div>
                  <span className="text-xs text-gray-400">AI is typing...</span>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="glass-card rounded-b-2xl border-t border-white/10 p-4">
        <div className="flex items-end space-x-3">
          <div className="flex-1">
            <textarea
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Type your message or describe the civic issue..."
              className="w-full bg-dark-700 border border-white/20 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:outline-none focus:border-primary-500 resize-none"
              rows={2}
            />
          </div>
          
          <div className="flex flex-col space-y-2">
            <button
              onClick={handleVoiceInput}
              className={`w-10 h-10 rounded-lg flex items-center justify-center transition-all ${
                isListening 
                  ? 'bg-red-500 hover:bg-red-600 text-white' 
                  : 'bg-white/10 hover:bg-white/20 text-gray-400 hover:text-white'
              }`}
            >
              {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>
            
            <button
              onClick={handleSendMessage}
              disabled={!inputMessage.trim()}
              className="w-10 h-10 bg-gradient-to-r from-primary-500 to-secondary-500 hover:from-primary-600 hover:to-secondary-600 text-white rounded-lg flex items-center justify-center transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
        
        <div className="flex items-center justify-between mt-3">
          <div className="flex items-center space-x-4 text-xs text-gray-400">
            <div className="flex items-center space-x-1">
              <Brain className="w-3 h-3" />
              <span>AI Powered</span>
            </div>
            <div className="flex items-center space-x-1">
              <Languages className="w-3 h-3" />
              <span>Multilingual</span>
            </div>
            <div className="flex items-center space-x-1">
              <Zap className="w-3 h-3" />
              <span>24/7 Available</span>
            </div>
          </div>
          
          {user && (
            <div className="text-xs text-gray-400">
              Points: {user.points} • Level: {user.level}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AIChat;
