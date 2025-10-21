import { useState, useRef, useEffect } from 'react';
import { Mic, Send, RotateCcw, MapPin, Map, Search } from 'lucide-react';
import { toast } from 'sonner';
import MapPicker from './MapPicker';

declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

interface Message {
  role: 'assistant' | 'user';
  content: string;
  isTyping?: boolean;
  location?: {
    lat: number;
    lng: number;
    address: string;
  };
}

interface LocationAssistantProps {
  onLocationSelect: (lat: number, lng: number, address: string) => void;
}

const LocationAssistant: React.FC<LocationAssistantProps> = ({ onLocationSelect }) => {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: "Hi! I'm your location assistant. You can:\n• Use your current location\n• Set location on map\n• Search for a specific place\n• Tell me an address or place name"
    }
  ]);
  const [input, setInput] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const [coordinates, setCoordinates] = useState<[number, number] | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showLocationOptions, setShowLocationOptions] = useState(true);
  const inputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  // Scroll to bottom of messages when new messages are added
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);
  
  // Declare SpeechRecognition type
  interface SpeechRecognition extends EventTarget {
    continuous: boolean;
    interimResults: boolean;
    lang: string;
    onresult: (event: any) => void;
    onerror: (event: any) => void;
    onend: () => void;
    start: () => void;
    stop: () => void;
  }
  
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  
  // Initialize speech recognition
  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (SpeechRecognition) {
          const recognition = new SpeechRecognition();
          recognition.continuous = false;
          recognition.interimResults = false;
          recognition.lang = 'en-US';
          
          recognition.onresult = (event: any) => {
            const transcript = event.results[0][0].transcript;
            setInput(transcript);
            handleSendMessage(transcript);
          };
          
          recognition.onerror = (event: any) => {
            console.error('Speech recognition error', event);
            toast.error('Error recognizing speech. Please try again.');
            setIsListening(false);
          };
          
          recognition.onend = () => {
            setIsListening(false);
          };
          
          recognitionRef.current = recognition;
        } else {
          toast('Speech recognition is not supported in your browser');
        }
      } catch (error) {
        console.error('Error initializing speech recognition:', error);
        toast.error('Error initializing speech recognition');
      }
    }
    
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (error) {
          console.error('Error stopping recognition:', error);
        }
      }
    };
  }, []);

  // Handle voice input using Deepgram
  const startListening = async () => {
    try {
      // First try browser's built-in speech recognition
      if (recognitionRef.current) {
        recognitionRef.current.start();
        setIsListening(true);
        return;
      }
      
      // Fallback to Deepgram if browser speech recognition is not available
      setIsListening(true);
      setInput('');
      
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      const audioChunks: BlobPart[] = [];
      
      mediaRecorder.ondataavailable = (e: BlobEvent) => {
        if (e.data.size > 0) {
          audioChunks.push(e.data);
        }
      };
      
      mediaRecorder.onstop = async () => {
        try {
          const audioBlob = new Blob(audioChunks, { type: 'audio/wav' });
          await transcribeAudio(audioBlob);
        } catch (error) {
          console.error('Error in transcription:', error);
          toast.error('Error transcribing audio. Please try again.');
        } finally {
          // Clean up
          stream.getTracks().forEach(track => track.stop());
          setIsListening(false);
        }
      };
      
      // Start recording
      mediaRecorder.start();
      
      // Stop recording after 10 seconds of silence or error
      const stopTimeout = setTimeout(() => {
        if (mediaRecorder.state === 'recording') {
          mediaRecorder.stop();
        }
      }, 10000);
      
      // Clean up timeout when component unmounts or recording stops
      return () => {
        clearTimeout(stopTimeout);
      };
      
    } catch (error) {
      console.error('Error in voice input:', error);
      toast.error('Error accessing microphone. Please check permissions.');
      setIsListening(false);
    }
  };
  
  const transcribeAudio = async (audioBlob: Blob) => {
    try {
      const formData = new FormData();
      formData.append('audio', audioBlob, 'recording.wav');
      
      const response = await fetch('/api/transcribe', {
        method: 'POST',
        body: formData,
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Transcription failed');
      }
      
      const data = await response.json();
      const transcript = data.text || data.transcript;
      
      if (transcript) {
        setInput(transcript);
        handleSendMessage(transcript);
        return transcript;
      } else {
        throw new Error('No transcription returned from the server');
      }
      
    } catch (error) {
      console.error('Error in transcribeAudio:', error);
      throw error; // Re-throw to be handled by the caller
    } finally {
      setIsListening(false);
    }
  };

  // Handle current location
  const handleUseCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude } = position.coords;
          setCoordinates([latitude, longitude]);
          setShowLocationOptions(false);
          
          // Add user message
          setMessages(prev => [...prev, { role: 'user', content: 'Use my current location' }]);
          
          // Show typing indicator
          setMessages(prev => [...prev, { role: 'assistant', content: '...', isTyping: true }]);
          
          try {
            // Reverse geocode to get address
            const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`);
            const data = await response.json();
            const address = data.display_name || 'Current location';
            
            // Update messages with location confirmation
            setMessages(prev => [
              ...prev.filter(m => !m.isTyping),
              {
                role: 'assistant',
                content: `Perfect! I've got your current location: ${address}`,
                location: { lat: latitude, lng: longitude, address }
              }
            ]);
            
            // Call the callback
            if (onLocationSelect) {
              onLocationSelect(latitude, longitude, address);
            }
          } catch (error) {
            console.error('Error reverse geocoding:', error);
            setMessages(prev => [
              ...prev.filter(m => !m.isTyping),
              {
                role: 'assistant',
                content: `Current location set successfully! (${latitude.toFixed(6)}, ${longitude.toFixed(6)})`,
                location: { lat: latitude, lng: longitude, address: 'Current location' }
              }
            ]);
            
            if (onLocationSelect) {
              onLocationSelect(latitude, longitude, 'Current location');
            }
          }
        },
        (error) => {
          console.error('Geolocation error:', error);
          toast.error('Unable to get location. Please allow location access.');
          setMessages(prev => [...prev, { 
            role: 'assistant', 
            content: "I couldn't access your current location. Please make sure location permissions are enabled or try selecting a location on the map." 
          }]);
        }
      );
    } else {
      toast.error('Geolocation is not supported by this browser.');
      setMessages(prev => [...prev, { 
        role: 'assistant', 
        content: "Your browser doesn't support location services. Please try selecting a location on the map instead." 
      }]);
    }
  };

  // Handle map location selection
  const handleSetLocationOnMap = () => {
    setShowMap(true);
    setShowLocationOptions(false);
    setMessages(prev => [...prev, 
      { role: 'user', content: 'Set location on map' },
      { role: 'assistant', content: 'Great! Please click on the map below to select your location.' }
    ]);
  };

  // Handle search for location
  const handleSearchLocation = async () => {
    if (!searchQuery.trim()) {
      toast.error('Please enter a location to search');
      return;
    }

    // Add user message
    setMessages(prev => [...prev, { role: 'user', content: `Search for: ${searchQuery}` }]);
    
    // Show typing indicator
    setMessages(prev => [...prev, { role: 'assistant', content: '...', isTyping: true }]);
    
    try {
      const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}&limit=1`);
      const data = await response.json();
      
      if (data && data.length > 0) {
        const { lat, lon, display_name } = data[0];
        const location = {
          lat: parseFloat(lat),
          lng: parseFloat(lon),
          address: display_name
        };
        
        setCoordinates([location.lat, location.lng]);
        setShowMap(true);
        setShowLocationOptions(false);
        
        setMessages(prev => [
          ...prev.filter(m => !m.isTyping),
          {
            role: 'assistant',
            content: `Found location: ${display_name}. Is this correct?`,
            location
          }
        ]);
        
        // Auto-confirm after showing on map
        setTimeout(() => {
          if (onLocationSelect) {
            onLocationSelect(location.lat, location.lng, location.address);
          }
        }, 2000);
      } else {
        setMessages(prev => [
          ...prev.filter(m => !m.isTyping),
          {
            role: 'assistant',
            content: `I couldn't find "${searchQuery}". Could you try a different search term or use the map to select your location?`
          }
        ]);
      }
    } catch (error) {
      console.error('Search error:', error);
      setMessages(prev => [
        ...prev.filter(m => !m.isTyping),
        {
          role: 'assistant',
          content: "There was an error searching for that location. Please try again or use the map to select your location."
        }
      ]);
    }
    
    setSearchQuery('');
  };

  const handleSendMessage = async (message = input) => {
    if (!message.trim()) return;

    // Add user message
    const userMessage: Message = { role: 'user', content: message };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    
    // Show typing indicator
    setMessages(prev => [...prev, { role: 'assistant', content: '...', isTyping: true }]);
    
    try {
      // Try to geocode the location
      const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(message)}`);
      const data = await response.json();
      
      if (data && data.length > 0) {
        const { lat, lon, display_name } = data[0];
        const location = {
          lat: parseFloat(lat),
          lng: parseFloat(lon),
          address: display_name
        };
        
        // Update coordinates and show map
        setCoordinates([location.lat, location.lng]);
        setShowMap(true);
        
        // Update messages with location confirmation
        setMessages(prev => [
          ...prev.filter(m => !m.isTyping),
          {
            role: 'assistant',
            content: `I found this location: ${display_name}. Is this correct?`,
            location
          }
        ]);
        
        // Auto-confirm after a delay
        setTimeout(() => {
          if (onLocationSelect) {
            onLocationSelect(location.lat, location.lng, location.address || '');
          }
        }, 2000);
        
      } else {
        // No location found
        setMessages(prev => [
          ...prev.filter(m => !m.isTyping),
          {
            role: 'assistant',
            content: "I couldn't find that location. Could you please provide more details or try a different address?"
          }
        ]);
      }
    } catch (error) {
      console.error('Error geocoding location:', error);
      toast.error('Error finding location. Please try again.');
    }
  };

  // Handle map click events (just for initial positioning)
  const handleMapClick = (lat: number, lng: number) => {
    setCoordinates([lat, lng]);
  };

  // Handle location confirmation from MapPicker
  const handleLocationConfirm = (lat: number, lng: number, address: string) => {
    const location = { lat, lng, address };
    
    // Update messages with confirmed location
    setMessages(prev => [
      ...prev,
      {
        role: 'assistant',
        content: `Perfect! I've set your location to: ${address}`,
        location
      }
    ]);
    
    // Hide map and reset state
    setShowMap(false);
    setShowLocationOptions(false);
    
    // Call the parent callback
    onLocationSelect(location.lat, location.lng, location.address);
  };

  const resetConversation = () => {
    setMessages([
      {
        role: 'assistant',
        content: "Hi! I'm your location assistant. You can:\n• Use your current location\n• Set location on map\n• Search for a specific place\n• Tell me an address or place name"
      }
    ]);
    setInput('');
    setShowMap(false);
    setCoordinates(null);
    setSearchQuery('');
    setShowLocationOptions(true);
    
    // Reset any ongoing speech recognition
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (error) {
        console.error('Error stopping recognition:', error);
      }
    }
    setIsListening(false);
  };

  return (
    <div className="flex flex-col h-[500px] bg-white dark:bg-gray-900 rounded-lg shadow-lg overflow-hidden">
      <div className="flex-1 p-4 overflow-y-auto">
        {messages.map((message, index) => (
          <div
            key={index}
            className={`flex mb-4 ${message.role === 'assistant' ? 'justify-start' : 'justify-end'}`}
          >
            <div
              className={`max-w-[80%] rounded-lg p-3 ${
                message.role === 'assistant'
                  ? 'bg-gray-700 text-white'
                  : 'bg-blue-500 text-white'
              }`}
            >
              {message.content}
            </div>
          </div>
        ))}
        
        {showLocationOptions && (
          <div className="mt-4 space-y-3">
            <div className="grid grid-cols-1 gap-3">
              <button
                onClick={handleUseCurrentLocation}
                className="w-full bg-gradient-to-r from-green-500 to-blue-500 hover:from-green-600 hover:to-blue-600 text-white font-semibold py-3 px-4 rounded-xl transition-all duration-300 flex items-center justify-center gap-2"
              >
                <MapPin className="w-5 h-5" />
                Use Current Location
              </button>
              
              <button
                onClick={handleSetLocationOnMap}
                className="w-full bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white font-semibold py-3 px-4 rounded-xl transition-all duration-300 flex items-center justify-center gap-2"
              >
                <Map className="w-5 h-5" />
                Set Location on Map
              </button>
            </div>
            
            <div className="flex gap-2">
              <div className="flex-1 relative">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSearchLocation()}
                  placeholder="Search for a place..."
                  className="w-full px-4 py-2 pr-10 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              </div>
              <button
                onClick={handleSearchLocation}
                disabled={!searchQuery.trim()}
                className="px-4 py-2 bg-blue-500 text-white rounded-full hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Search className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
        
        {showMap && (
          <div className="mt-4 rounded-lg overflow-hidden" style={{ height: '400px' }}>
            <MapPicker
              onLocationSelect={handleMapClick}
              onLocationConfirm={handleLocationConfirm}
              initialPosition={coordinates || [28.6139, 77.2090]} // Default to Delhi if no coordinates
              className="w-full h-full"
              style={{ height: '100%', minHeight: '400px' }}
            />
          </div>
        )}
      </div>

      <div className="p-4 border-t border-gray-200 dark:border-gray-700">
        <div className="flex items-center space-x-2">
          <button
            onClick={startListening}
            disabled={isListening}
            className={`p-2 rounded-full ${
              isListening
                ? 'bg-red-500 text-white'
                : 'bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200'
            }`}
            aria-label={isListening ? 'Listening...' : 'Voice input'}
          >
            <Mic className="w-5 h-5" />
          </button>
          
          <div className="flex-1 relative">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
              placeholder="Type or say an address..."
              className="w-full px-4 py-2 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          
          <button
            onClick={() => handleSendMessage()}
            disabled={!input.trim()}
            className="p-2 rounded-full bg-blue-500 text-white disabled:opacity-50"
            aria-label="Send message"
          >
            <Send className="w-5 h-5" />
          </button>
          
          <button
            onClick={resetConversation}
            className="p-2 rounded-full text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
            aria-label="Reset conversation"
          >
            <RotateCcw className="w-5 h-5" />
          </button>
        </div>
        
        <div className="mt-2 text-xs text-gray-500 dark:text-gray-400 text-center">
          Try saying: "123 Main St, New York" or "Eiffel Tower"
        </div>
      </div>
    </div>
  );
};

export default LocationAssistant;
