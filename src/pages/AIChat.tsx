 import React, { useState, useCallback, useRef, Suspense } from 'react';
import { motion } from 'framer-motion';
import { 
  Mic, 
  Upload, 
  MapPin, 
  Search, 
  RotateCw,
  Bot,
  ImageIcon,
  AlertCircle,
  CheckCircle,
  Map as MapIcon,
  Camera
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import LocationAssistant from '../components/LocationAssistant';
import { useIsAuthenticated } from '../store/useStore';
import { apiFetch } from '../utils/api';

// Glass card component
const GlassCard: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => (
  <div className={`bg-white/10 backdrop-blur-lg border border-white/20 rounded-xl ${className}`}>
    {children}
  </div>
);

const AIAgentPage: React.FC = () => {
  const navigate = useNavigate();
  const isAuthenticated = useIsAuthenticated();
  // UI State
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<any>(null);
  const [aiResponse, setAiResponse] = useState<string>('');
  const [location, setLocation] = useState<{
    latitude: number;
    longitude: number;
    address?: string;
  } | null>(null);
  const [workflowStep, setWorkflowStep] = useState<'upload' | 'analyze' | 'location' | 'voice' | 'submit' | 'complete'>('upload');
  const [isRecording, setIsRecording] = useState(false);
  const [voiceDescription, setVoiceDescription] = useState<string>('');
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  const handleImageUpload = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedImage(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        setImagePreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  }, []);

  const analyzeImage = useCallback(async () => {
    if (!selectedImage) return;

    setIsAnalyzing(true);
    try {
      const formData = new FormData();
      formData.append('image', selectedImage);

      const response = await fetch('http://localhost:5000/api/ai-agent/analyze-image', {
        method: 'POST',
        credentials: 'include',
        body: formData
      });

      const result = await response.json();
      
      if (result.success) {
        setAnalysisResult(result.analysis);
        toast.success('Image analyzed successfully!');
        
        if (result.analysis.issueDetected) {
          setAiResponse(`I've detected a ${result.analysis.category} issue: ${result.analysis.issueType}. ${result.analysis.description}. Now let's set the location for this issue.`);
          setWorkflowStep('location');
        } else {
          setAiResponse("I couldn't detect any specific civic issues in this image. Let's proceed with location setting anyway.");
          setWorkflowStep('location');
        }
      } else {
        toast.error('Failed to analyze image');
      }
    } catch (error) {
      console.error('Analysis error:', error);
      toast.error('Failed to analyze image');
    } finally {
      setIsAnalyzing(false);
    }
  }, [selectedImage]);

  const getCurrentLocation = useCallback(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLocation({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude
          });
          toast.success('Location captured!');
          setWorkflowStep('voice');
          setAiResponse('Great! Location set. Now please describe the issue in your own words using voice input.');
        },
        (error) => {
          console.error('Location error:', error);
          toast.error('Unable to get location');
        }
      );
    }
  }, []);

  const startVoiceRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        audioChunksRef.current.push(event.data);
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/wav' });
        await transcribeAudio(audioBlob);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      toast.success('Recording started! Speak now...');
    } catch (error) {
      console.error('Voice recording error:', error);
      toast.error('Unable to access microphone');
    }
  }, []);

  const stopVoiceRecording = useCallback(() => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      toast.success('Recording stopped. Processing...');
    }
  }, [isRecording]);

  const transcribeAudio = useCallback(async (audioBlob: Blob) => {
    setIsTranscribing(true);
    try {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64Audio = (reader.result as string).split(',')[1];
        
        // Check if user is authenticated
        const token = localStorage.getItem('token');
        if (!token) {
          toast.error('Please log in to use voice transcription');
          setTimeout(() => navigate('/login'), 2000);
          return;
        }

        const response = await fetch('http://localhost:5000/api/transcribe', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            audioData: base64Audio,
            mimeType: 'audio/webm'
          })
        });

        console.log('Transcribe response status:', response.status);
        const result = await response.json();
        console.log('Transcribe response:', result);
        
        if (result.success && result.transcript) {
          setVoiceDescription(result.transcript);
          setWorkflowStep('submit');
          setAiResponse(`Perfect! I heard: "${result.transcript}". Now I'll automatically submit this issue report.`);
          setTimeout(() => autoSubmitIssue(result.transcript), 2000);
        } else {
          toast.error(result.message || 'Failed to transcribe audio');
        }
      };
      reader.readAsDataURL(audioBlob);
    } catch (error) {
      console.error('Transcription error:', error);
      toast.error('Failed to process voice input');
    } finally {
      setIsTranscribing(false);
    }
  }, []);

  const handleLocationSet = useCallback((lat: number, lng: number, address: string) => {
    setLocation({ latitude: lat, longitude: lng, address });
    setWorkflowStep('voice');
    toast.success('Location set successfully!');
    setAiResponse('Great! Location set. Now please describe the issue in your own words using voice input (optional).');
  }, []);

  const openMapForLocation = useCallback(() => {
    // Switch to the location step to render LocationAssistant
    setWorkflowStep('location');
    setAiResponse('Opening map. Please search or click on the map to pick the location.');
    toast('Please use the map interface to select a location', {
      icon: 'ℹ️',
      duration: 3000
    });
  }, []);


  const searchForPlace = useCallback(() => {
    if (!searchQuery.trim()) {
      toast.error('Please enter a location to search');
      searchInputRef.current?.focus();
      return;
    }

    // Show loading state
    const loadingToast = toast.loading(`Searching for: ${searchQuery}`);
    
    // In a real app, you would call a geocoding service here
    setTimeout(() => {
      // Simulate API call delay
      const success = Math.random() > 0.2; // 80% success rate for demo
      
      if (success) {
        const newLat = 28.6139 + (Math.random() * 0.1 - 0.05);
        const newLng = 77.2090 + (Math.random() * 0.1 - 0.05);
        
        handleLocationSet(newLat, newLng, '');
        
        toast.success(`Location found: ${searchQuery}`, { id: loadingToast });
      } else {
        toast.error('Location not found. Please try a different search term.', { id: loadingToast });
      }
    }, 1500);
  }, [searchQuery, handleLocationSet]);

  const handleSearchKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      searchForPlace();
    }
  }, [searchForPlace]);

  const autoSubmitIssue = useCallback(async (description: string) => {
    try {
      console.log('Submit issue - Authentication check:', isAuthenticated ? 'Authenticated' : 'Not authenticated');
      
      if (!isAuthenticated) {
        toast.error('Please log in to submit issues');
        setTimeout(() => navigate('/login'), 2000);
        return;
      }

      const response = await apiFetch('/api/ai-agent/submit-issue', {
        method: 'POST',
        body: JSON.stringify({
          structuredIssue: analysisResult,
          imageAnalysis: analysisResult,
          voiceDescription: description,
          location: location ? {
            type: 'Point',
            coordinates: [location.longitude, location.latitude],
            address: location.address
          } : null
        })
      });

      console.log('Issue submitted successfully:', response);
      toast.success('Issue submitted successfully!');
      setWorkflowStep('complete'); // Move to completion step
    } catch (error) {
      console.error('Submission error:', error);
      toast.error('Failed to submit issue');
    }
  }, [analysisResult, location, isAuthenticated, navigate]);


  return (
    <div className="min-h-screen bg-gray-900 text-white">
      <div className="container mx-auto px-4 py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent mb-4 font-display">
            AI Civic Assistant
          </h1>
          <p className="text-gray-400 text-lg">
            Smart civic issue detection through image analysis and voice interaction
          </p>
        </motion.div>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Image Analysis Section */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
          >
            <GlassCard className="p-6">
              <div className="flex items-center gap-3 mb-6">
                <ImageIcon className="w-6 h-6 text-blue-400" />
                <h2 className="text-xl font-semibold text-white">Image Analysis</h2>
              </div>

              {/* Image Upload Area */}
              <div className="border-2 border-dashed border-white/30 rounded-xl p-8 text-center mb-6 hover:border-white/50 transition-colors">
                {imagePreview ? (
                  <div className="space-y-4">
                    <img src={imagePreview} alt="Preview" className="max-h-64 mx-auto rounded-lg" />
                    <div className="flex gap-3 justify-center">
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={analyzeImage}
                        disabled={isAnalyzing}
                        className="bg-gradient-to-r from-blue-500 to-purple-600 px-6 py-2 rounded-lg font-medium flex items-center gap-2"
                      >
                        {isAnalyzing ? <RotateCw className="w-4 h-4 animate-spin" /> : <Bot className="w-4 h-4" />}
                        {isAnalyzing ? 'Analyzing...' : 'Analyze Issue'}
                      </motion.button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <ImageIcon className="w-16 h-16 mx-auto text-gray-400" />
                    <p className="text-gray-300">Upload or capture an image of the civic issue</p>
                    <div className="flex gap-3 justify-center">
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => fileInputRef.current?.click()}
                        className="bg-gradient-to-r from-green-500 to-blue-500 px-4 py-2 rounded-lg font-medium flex items-center gap-2"
                      >
                        <Upload className="w-4 h-4" />
                        Upload
                      </motion.button>
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => cameraInputRef.current?.click()}
                        className="bg-gradient-to-r from-blue-500 to-cyan-500 px-4 py-2 rounded-lg font-medium flex items-center gap-2"
                      >
                        <Camera className="w-4 h-4" />
                        Camera
                      </motion.button>
                    </div>
                  </div>
                )}
              </div>

              {/* Analysis Results */}
              {analysisResult && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-white/10 rounded-lg p-4 space-y-3"
                >
                  <div className="flex items-center gap-2">
                    {analysisResult.issueDetected ? (
                      <AlertCircle className="w-5 h-5 text-orange-400" />
                    ) : (
                      <CheckCircle className="w-5 h-5 text-green-400" />
                    )}
                    <span className="font-medium text-white">
                      {analysisResult.issueDetected ? 'Issue Detected' : 'No Issue Found'}
                    </span>
                  </div>
                  
                  {analysisResult.issueDetected && (
                    <div className="space-y-2 text-sm">
                      <p><span className="text-gray-400">Category:</span> <span className="text-white capitalize">{analysisResult.category}</span></p>
                      <p><span className="text-gray-400">Type:</span> <span className="text-white">{analysisResult.issueType}</span></p>
                      <p><span className="text-gray-400">Severity:</span> <span className={`capitalize ${
                        analysisResult.severity === 'critical' ? 'text-red-400' :
                        analysisResult.severity === 'high' ? 'text-orange-400' :
                        analysisResult.severity === 'medium' ? 'text-yellow-400' : 'text-green-400'
                      }`}>{analysisResult.severity}</span></p>
                      <p><span className="text-gray-400">Confidence:</span> <span className="text-white">{Math.round(analysisResult.confidence * 100)}%</span></p>
                    </div>
                  )}
                </motion.div>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
              />
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleImageUpload}
                className="hidden"
              />
            </GlassCard>
          </motion.div>

          {/* Workflow Progress Section */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
          >
            <GlassCard className="p-6">
              <div className="flex items-center gap-3 mb-6">
                <Bot className="w-6 h-6 text-purple-400" />
                <h2 className="text-xl font-semibold text-white">AI Agent Workflow</h2>
              </div>

              {/* Workflow Progress */}
              <div className="mb-6">
                <div className="flex items-center justify-between text-xs text-gray-400 mb-2">
                  <span className={workflowStep === 'upload' || workflowStep === 'analyze' ? 'text-blue-400' : workflowStep === 'location' || workflowStep === 'voice' || workflowStep === 'submit' || workflowStep === 'complete' ? 'text-green-400' : ''}>Image</span>
                  <span className={workflowStep === 'location' ? 'text-blue-400' : workflowStep === 'voice' || workflowStep === 'submit' || workflowStep === 'complete' ? 'text-green-400' : 'text-gray-400'}>Location</span>
                  <span className={workflowStep === 'voice' ? 'text-blue-400' : workflowStep === 'submit' || workflowStep === 'complete' ? 'text-green-400' : 'text-gray-400'}>Voice</span>
                  <span className={workflowStep === 'submit' ? 'text-blue-400' : workflowStep === 'complete' ? 'text-green-400' : 'text-gray-400'}>Submit</span>
                </div>
                <div className="w-full bg-gray-700 rounded-full h-2">
                  <div 
                    className="bg-gradient-to-r from-blue-500 to-purple-500 h-2 rounded-full transition-all duration-500"
                    style={{
                      width: workflowStep === 'upload' ? '25%' : 
                             workflowStep === 'analyze' ? '25%' :
                             workflowStep === 'location' ? '50%' : 
                             workflowStep === 'voice' ? '75%' : 
                             workflowStep === 'submit' ? '90%' : 
                             workflowStep === 'complete' ? '100%' : '0%'
                    }}
                  />
                </div>
              </div>

              {/* AI Response */}
              {aiResponse && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-gradient-to-r from-blue-500/20 to-purple-500/20 rounded-lg p-4 mb-6"
                >
                  <div className="flex items-start gap-3">
                    <Bot className="w-5 h-5 text-blue-400 mt-0.5" />
                    <p className="text-white text-sm leading-relaxed">{aiResponse}</p>
                  </div>
                </motion.div>
              )}

              {/* Dynamic Controls Based on Workflow Step */}
              <div className="space-y-4">
                {workflowStep === 'location' ? (
                  <div className="h-[600px] flex flex-col">
                    <Suspense fallback={<div className="flex items-center justify-center h-full"><RotateCw className="w-6 h-6 animate-spin" /></div>}>
                      <LocationAssistant onLocationSelect={handleLocationSet} />
                    </Suspense>
                  </div>
                ) : workflowStep === 'voice' ? (
                  <div className="space-y-3">
                    {!isRecording ? (
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={startVoiceRecording}
                        className="w-full bg-gradient-to-r from-red-500 to-pink-500 p-4 rounded-xl font-medium flex items-center justify-center gap-3"
                      >
                        <Mic className="w-5 h-5" />
                        Start Voice Description
                      </motion.button>
                    ) : (
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={stopVoiceRecording}
                        className="w-full bg-gradient-to-r from-gray-500 to-gray-600 p-4 rounded-xl font-medium flex items-center justify-center gap-3"
                      >
                        <div className="w-5 h-5 bg-red-500 rounded-sm animate-pulse" />
                        Stop Recording
                      </motion.button>
                    )}
                    
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => {
                        setWorkflowStep('submit');
                        setAiResponse("Skipping voice description. Now submitting your issue report...");
                        setTimeout(() => autoSubmitIssue(""), 1000);
                      }}
                      className="w-full border border-white/20 hover:bg-white/5 p-4 rounded-xl font-medium flex items-center justify-center gap-3 text-white/70 hover:text-white transition-colors"
                    >
                      Skip Voice Description
                    </motion.button>
                    
                    {isTranscribing && (
                      <div className="text-center text-gray-400 text-sm">
                        <RotateCw className="w-4 h-4 animate-spin mx-auto mb-2" />
                        Processing voice input...
                      </div>
                    )}
                  </div>
                ) : workflowStep === 'submit' ? (
                  <div className="text-center text-gray-400 text-sm">
                    <RotateCw className="w-6 h-6 animate-spin mx-auto mb-2" />
                    AI Agent is submitting your issue report...
                  </div>
                ) : workflowStep === 'complete' ? (
                  <div className="text-center">
                    <CheckCircle className="w-12 h-12 text-green-400 mx-auto mb-3" />
                    <p className="text-green-400 font-medium">Issue Successfully Submitted!</p>
                    <p className="text-gray-400 text-sm mt-2">Resetting in a few seconds...</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={getCurrentLocation}
                      className="w-full bg-gradient-to-r from-green-500 to-blue-500 p-4 rounded-xl font-medium flex items-center justify-center gap-3"
                    >
                      <MapPin className="w-5 h-5" />
                      {location ? 'Location Set ✓' : 'Use Current Location'}
                    </motion.button>
                    
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={openMapForLocation}
                      className="w-full border border-white/20 hover:bg-white/5 p-4 rounded-xl font-medium flex items-center justify-center gap-3 text-white/70 hover:text-white transition-colors"
                    >
                      <MapIcon className="w-5 h-5" />
                      Select on Map
                    </motion.button>
                    
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Search className="h-5 w-5 text-gray-400" />
                      </div>
                      <input
                        ref={searchInputRef}
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        onKeyDown={handleSearchKeyDown}
                        className="block w-full pl-10 pr-12 py-3 border border-white/20 bg-white/5 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="Search for a place..."
                      />
                      <div className="absolute inset-y-0 right-0 flex items-center pr-3">
                        <button
                          onClick={searchForPlace}
                          className="text-blue-400 hover:text-blue-300 focus:outline-none"
                          aria-label="Search"
                        >
                          <Search className="h-5 w-5" />
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Voice Description Display */}
              {voiceDescription && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-6 bg-white/10 rounded-lg p-4"
                >
                  <h3 className="text-sm font-medium text-gray-300 mb-2">Voice Description</h3>
                  <p className="text-white text-sm">{voiceDescription}</p>
                </motion.div>
              )}
            </GlassCard>
          </motion.div>
        </div>


        {/* Capabilities Info */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="mt-8"
        >
          <GlassCard className="p-6">
            <h3 className="text-lg font-semibold text-white mb-4">AI Agent Capabilities</h3>
            <div className="grid md:grid-cols-3 gap-4 text-sm">
              <div className="space-y-2">
                <h4 className="font-medium text-blue-400">Image Analysis</h4>
                <ul className="text-gray-400 space-y-1">
                  <li>• Pothole detection</li>
                  <li>• Street light issues</li>
                  <li>• Garbage problems</li>
                  <li>• Drainage issues</li>
                </ul>
              </div>
              <div className="space-y-2">
                <h4 className="font-medium text-purple-400">Voice Interaction</h4>
                <ul className="text-gray-400 space-y-1">
                  <li>• Voice descriptions</li>
                  <li>• Optional voice input</li>
                  <li>• Easy recording</li>
                  <li>• Skip anytime</li>
                </ul>
              </div>
              <div className="space-y-2">
                <h4 className="font-medium text-green-400">Smart Processing</h4>
                <ul className="text-gray-400 space-y-1">
                  <li>• Severity assessment</li>
                  <li>• Location detection</li>
                  <li>• Auto-submission</li>
                  <li>• Database integration</li>
                </ul>
              </div>
            </div>
          </GlassCard>
        </motion.div>
      </div>
    </div>
  );
};

export default AIAgentPage;
