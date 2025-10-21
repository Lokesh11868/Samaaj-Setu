import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Brain, Zap, CheckCircle, AlertTriangle, Loader2 } from 'lucide-react';
import { useStore } from '../../store/useStore';

interface AIAnalysisResult {
  category: string;
  confidence: number;
  severity: 'low' | 'medium' | 'high' | 'critical';
  suggestedActions: string[];
  estimatedCost: number;
  estimatedTime: string;
  department: string;
  priority: number;
}

interface AIAnalyzerProps {
  imageUrl?: string;
  description: string;
  onAnalysisComplete: (result: AIAnalysisResult) => void;
  onAnalysisStart: () => void;
}

const AIAnalyzer: React.FC<AIAnalyzerProps> = ({
  imageUrl,
  description,
  onAnalysisComplete,
  onAnalysisStart
}) => {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisProgress, setAnalysisProgress] = useState(0);
  const [currentStep, setCurrentStep] = useState('');
  const [result, setResult] = useState<AIAnalysisResult | null>(null);
  const { addPoints } = useStore();

  const analysisSteps = [
    'Analyzing image content...',
    'Processing text description...',
    'Classifying issue category...',
    'Assessing severity level...',
    'Generating recommendations...',
    'Calculating estimates...',
    'Finalizing analysis...'
  ];

  const simulateAIAnalysis = async () => {
    setIsAnalyzing(true);
    onAnalysisStart();
    setAnalysisProgress(0);
    setResult(null);

    // Simulate AI analysis steps
    for (let i = 0; i < analysisSteps.length; i++) {
      setCurrentStep(analysisSteps[i]);
      setAnalysisProgress((i + 1) * (100 / analysisSteps.length));
      
      // Simulate processing time
      await new Promise(resolve => setTimeout(resolve, 800 + Math.random() * 400));
    }

    // Generate mock AI result based on description
    const mockResult: AIAnalysisResult = generateMockResult(description, imageUrl);
    
    setResult(mockResult);
    setIsAnalyzing(false);
    onAnalysisComplete(mockResult);
    
    // Award points for AI analysis
    addPoints(5);
  };

  const generateMockResult = (desc: string, img?: string): AIAnalysisResult => {
    const categories = [
      'Road Infrastructure', 'Water Supply', 'Waste Management', 
      'Street Lighting', 'Public Safety', 'Environmental', 'Transportation'
    ];
    
    const severities: ('low' | 'medium' | 'high' | 'critical')[] = ['low', 'medium', 'high', 'critical'];
    const departments = [
      'Public Works', 'Water Department', 'Sanitation', 'Electricity Board', 
      'Traffic Police', 'Environment Department', 'Transport Authority'
    ];

    const category = categories[Math.floor(Math.random() * categories.length)];
    const severity = severities[Math.floor(Math.random() * severities.length)];
    const department = departments[Math.floor(Math.random() * departments.length)];
    
    const confidence = 0.75 + Math.random() * 0.2; // 75-95% confidence
    
    const suggestedActions = [
      'Immediate inspection required',
      'Notify relevant department',
      'Schedule maintenance work',
      'Monitor progress regularly',
      'Update citizens on status'
    ];

    const estimatedCost = severity === 'critical' ? 50000 + Math.random() * 100000 :
                         severity === 'high' ? 20000 + Math.random() * 30000 :
                         severity === 'medium' ? 5000 + Math.random() * 15000 :
                         1000 + Math.random() * 4000;

    const estimatedTime = severity === 'critical' ? '1-2 days' :
                         severity === 'high' ? '3-5 days' :
                         severity === 'medium' ? '1-2 weeks' :
                         '2-4 weeks';

    const priority = severity === 'critical' ? 1 :
                    severity === 'high' ? 2 :
                    severity === 'medium' ? 3 : 4;

    return {
      category,
      confidence,
      severity,
      suggestedActions,
      estimatedCost,
      estimatedTime,
      department,
      priority
    };
  };

  useEffect(() => {
    if (description && description.length > 10) {
      simulateAIAnalysis();
    }
  }, [description, imageUrl]);

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'text-red-400 bg-red-500/20 border-red-500/30';
      case 'high': return 'text-orange-400 bg-orange-500/20 border-orange-500/30';
      case 'medium': return 'text-yellow-400 bg-yellow-500/20 border-yellow-500/30';
      case 'low': return 'text-green-400 bg-green-500/20 border-green-500/30';
      default: return 'text-gray-400 bg-gray-500/20 border-gray-500/30';
    }
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'critical': return <AlertTriangle className="w-4 h-4" />;
      case 'high': return <AlertTriangle className="w-4 h-4" />;
      case 'medium': return <AlertTriangle className="w-4 h-4" />;
      case 'low': return <CheckCircle className="w-4 h-4" />;
      default: return <CheckCircle className="w-4 h-4" />;
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto">
      <AnimatePresence mode="wait">
        {isAnalyzing && (
          <motion.div
            key="analyzing"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="glass-card text-center"
          >
            <div className="flex items-center justify-center mb-6">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                className="w-12 h-12 bg-gradient-to-r from-primary-500 to-secondary-500 rounded-full flex items-center justify-center"
              >
                <Brain className="w-6 h-6 text-white" />
              </motion.div>
            </div>
            
            <h3 className="text-xl font-semibold mb-4 text-white">
              AI Analysis in Progress
            </h3>
            
            <div className="mb-6">
              <div className="w-full bg-gray-700 rounded-full h-3 mb-2">
                <motion.div
                  className="bg-gradient-to-r from-primary-500 to-secondary-500 h-3 rounded-full"
                  initial={{ width: 0 }}
                  animate={{ width: `${analysisProgress}%` }}
                  transition={{ duration: 0.5 }}
                />
              </div>
              <p className="text-sm text-gray-300">{Math.round(analysisProgress)}% Complete</p>
            </div>
            
            <motion.p
              key={currentStep}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-primary-400 font-medium"
            >
              {currentStep}
            </motion.p>
            
            <div className="flex justify-center mt-4">
              <Loader2 className="w-5 h-5 text-primary-400 animate-spin" />
            </div>
          </motion.div>
        )}

        {result && !isAnalyzing && (
          <motion.div
            key="result"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="glass-card"
          >
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-gradient-to-r from-primary-500 to-secondary-500 rounded-full flex items-center justify-center">
                  <Zap className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="text-xl font-semibold text-white">AI Analysis Complete</h3>
                  <p className="text-sm text-gray-400">Confidence: {Math.round(result.confidence * 100)}%</p>
                </div>
              </div>
              
              <div className={`px-3 py-1 rounded-full border flex items-center space-x-2 ${getSeverityColor(result.severity)}`}>
                {getSeverityIcon(result.severity)}
                <span className="text-sm font-medium capitalize">{result.severity}</span>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <label className="text-sm text-gray-400">Category</label>
                  <p className="text-white font-medium">{result.category}</p>
                </div>
                
                <div>
                  <label className="text-sm text-gray-400">Assigned Department</label>
                  <p className="text-white font-medium">{result.department}</p>
                </div>
                
                <div>
                  <label className="text-sm text-gray-400">Priority Level</label>
                  <div className="flex items-center space-x-2">
                    <div className="flex space-x-1">
                      {[...Array(4)].map((_, i) => (
                        <div
                          key={i}
                          className={`w-2 h-2 rounded-full ${
                            i < (5 - result.priority) ? 'bg-primary-500' : 'bg-gray-600'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-sm text-gray-300">Level {result.priority}</span>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="text-sm text-gray-400">Estimated Cost</label>
                  <p className="text-white font-medium">₹{result.estimatedCost.toLocaleString()}</p>
                </div>
                
                <div>
                  <label className="text-sm text-gray-400">Estimated Resolution Time</label>
                  <p className="text-white font-medium">{result.estimatedTime}</p>
                </div>
                
                <div>
                  <label className="text-sm text-gray-400">AI Confidence</label>
                  <div className="flex items-center space-x-2">
                    <div className="flex-1 bg-gray-700 rounded-full h-2">
                      <div
                        className="bg-gradient-to-r from-primary-500 to-secondary-500 h-2 rounded-full"
                        style={{ width: `${result.confidence * 100}%` }}
                      />
                    </div>
                    <span className="text-sm text-gray-300">{Math.round(result.confidence * 100)}%</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6">
              <label className="text-sm text-gray-400 mb-3 block">Suggested Actions</label>
              <div className="space-y-2">
                {result.suggestedActions.map((action, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className="flex items-center space-x-3 p-3 bg-white/5 rounded-lg border border-white/10"
                  >
                    <div className="w-6 h-6 bg-primary-500/20 rounded-full flex items-center justify-center">
                      <span className="text-xs text-primary-400 font-bold">{index + 1}</span>
                    </div>
                    <span className="text-white text-sm">{action}</span>
                  </motion.div>
                ))}
              </div>
            </div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="mt-6 p-4 bg-gradient-to-r from-primary-500/10 to-secondary-500/10 rounded-lg border border-primary-500/20"
            >
              <div className="flex items-center space-x-2">
                <CheckCircle className="w-5 h-5 text-secondary-400" />
                <span className="text-secondary-400 font-medium">Analysis Complete</span>
              </div>
              <p className="text-gray-300 text-sm mt-1">
                This analysis will help route your issue to the appropriate department and provide accurate estimates for resolution.
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AIAnalyzer;
