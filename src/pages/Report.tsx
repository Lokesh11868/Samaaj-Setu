import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { toast } from 'react-hot-toast';
import { MapContainer, TileLayer, Marker, Popup, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { 
  MapPin, 
  Camera, 
  Upload, 
  Mic, 
  CheckCircle,
  ArrowRight,
  ArrowLeft,
  X,
  Search
} from 'lucide-react';
import { GlassCard } from '../components/ui/GlassCard';
import { useT } from '../utils/i18n';
import { generateTicketIds } from '../utils/tickets';
import { getAvailableCategories, getBackendCategory, canUserSubmitCategory, IssueCategory } from '../utils/departmentMapping';
import { useUser } from '../store/useStore';
import { useNavigate } from 'react-router-dom';

// Fix for default markers in Leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Location type
type LocationType = {
  latitude: number;
  longitude: number;
} | null;

// Map click handler component
interface MapClickHandlerProps {
  onLocationSelect: (lat: number, lng: number) => void;
}

const MapClickHandler: React.FC<MapClickHandlerProps> = ({ onLocationSelect }) => {
  useMapEvents({
    click: (e) => {
      const { lat, lng } = e.latlng;
      onLocationSelect(lat, lng);
    },
  });
  return null;
};

// Map controller component to handle smooth centering
interface MapControllerProps {
  center: { lat: number; lng: number };
  zoom: number;
}

const MapController: React.FC<MapControllerProps> = ({ center, zoom }) => {
  const map = useMapEvents({});
  
  useEffect(() => {
    // Use flyTo for smooth animated transitions
    map.flyTo([center.lat, center.lng], zoom, {
      animate: true,
      duration: 2.5, // 2.5 seconds for slow smooth movement
      easeLinearity: 0.1, // Controls the smoothness of the animation
      noMoveStart: false
    });
  }, [map, center.lat, center.lng, zoom]);
  
  return null;
};

const Report: React.FC = () => {
  const navigate = useNavigate();
  const [showTicketModal, setShowTicketModal] = useState(false);
  const [ticketIds, setTicketIds] = useState<{ issueTicketId?: string; citizenTicketId?: string }>({});

  const handleCloseTicketModal = () => {
    setShowTicketModal(false);
    // Reset form after user copies token IDs
    setIssueType('');
    setSeverity('');
    setDescription('');
    setLocation(null);
    setUploadedFiles([]);
    setCurrentStep(1);
  };

  const [currentStep, setCurrentStep] = useState(1);
  const t = useT();
  const user = useUser();
  const [issueType, setIssueType] = useState('');
  const [severity, setSeverity] = useState('');
  const [location, setLocation] = useState<LocationType>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [mapCenter, setMapCenter] = useState({ lat: 17.3850, lng: 78.4867 }); // Default to Hyderabad
  const [mapZoom, setMapZoom] = useState(13);

  // DESCRIPTION + VOICE states
  const [description, setDescription] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [transcript, setTranscript] = useState('');

  // MEDIA states
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  // Refs for recording internals
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const recognitionRef = useRef<any>(null);

  const steps = [
    { number: 1, title: t('issueType'), description: t('selectIssueCategory') },
    { number: 2, title: t('location'), description: t('markLocation') },
    { number: 3, title: t('details'), description: t('description') },
    { number: 4, title: t('media'), description: t('uploadMedia') },
    { number: 5, title: t('review'), description: t('reviewSubmission') }
  ];

  // Get available categories based on user's role and department
  const issueCategories: IssueCategory[] = user 
    ? getAvailableCategories(user.role, user.department)
    : [];

  const severityLevels = [
    { id: 'low', name: 'Low', color: 'bg-green-500', description: 'Minor inconvenience' },
    { id: 'medium', name: 'Medium', color: 'bg-yellow-500', description: 'Moderate impact' },
    { id: 'high', name: 'High', color: 'bg-orange-500', description: 'Significant problem' },
    { id: 'critical', name: 'Critical', color: 'bg-red-500', description: 'Immediate attention needed' }
  ];

  // --- Location handlers ---
  const handleUseCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          setLocation({ latitude, longitude });
          setMapCenter({ lat: latitude, lng: longitude });
          setMapZoom(16);
          console.log('Current Location:', latitude, longitude);
        },
        (error) => {
          console.error('Geolocation error:', error);
          toast.error('Unable to fetch location. Please allow location access.');
        }
      );
    } else {
      toast.error('Geolocation is not supported by this browser.');
    }
  };

  const handleMapClick = (lat: number, lng: number) => {
    setLocation({ latitude: lat, longitude: lng });
    setMapCenter({ lat, lng });
  };

  const handleSearchLocation = async () => {
    if (!searchQuery.trim()) return;
    
    try {
      // Using OpenStreetMap Nominatim API for geocoding
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}&limit=1`
      );
      const data = await response.json();
      
      if (data && data.length > 0) {
        const { lat, lon } = data[0];
        const latitude = parseFloat(lat);
        const longitude = parseFloat(lon);
        setLocation({ latitude, longitude });
        setMapCenter({ lat: latitude, lng: longitude });
        setMapZoom(16);
        toast.success('Location found!');
      } else {
        toast.error('Location not found. Please try a different search term.');
      }
    } catch (error) {
      console.error('Search error:', error);
      toast.error('Failed to search location. Please try again.');
    }
  };

  // --- Recording logic with Gemini transcription ---
  const startRecording = async () => {
    if (!navigator.mediaDevices || typeof MediaRecorder === 'undefined') {
      toast.error('Audio recording is not supported in this browser.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      audioChunksRef.current = [];

      const mr = new MediaRecorder(stream);
      mediaRecorderRef.current = mr;

      mr.ondataavailable = (ev: BlobEvent) => {
        if (ev.data && ev.data.size > 0) {
          audioChunksRef.current.push(ev.data);
        }
      };

      mr.onstop = async () => {
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        if (audioUrl) URL.revokeObjectURL(audioUrl);
        const url = URL.createObjectURL(blob);
        // Store blob for potential future use
        setAudioUrl(url);
        
        // Transcribe audio using Gemini
        await transcribeAudioWithGemini(blob);
        
        mediaStreamRef.current?.getTracks().forEach((t) => t.stop());
        mediaStreamRef.current = null;
      };

      mr.start();
      setIsRecording(true);
      toast.success('Recording started. Speak clearly...');
    } catch (err) {
      console.error(err);
      toast.error('Could not start recording — please allow microphone access.');
    }
  };

  // Transcribe audio using Gemini API
  const transcribeAudioWithGemini = async (audioBlob: Blob) => {
    try {
      toast.loading('Transcribing audio...', { id: 'transcription' });
      
      // Convert audio blob to base64 (handle large files safely)
      const arrayBuffer = await audioBlob.arrayBuffer();
      const uint8Array = new Uint8Array(arrayBuffer);
      let base64Audio = '';
      
      // Process in chunks to avoid stack overflow
      const chunkSize = 8192;
      for (let i = 0; i < uint8Array.length; i += chunkSize) {
        const chunk = uint8Array.slice(i, i + chunkSize);
        base64Audio += String.fromCharCode.apply(null, Array.from(chunk));
      }
      base64Audio = btoa(base64Audio);
      
      // Send to backend for Gemini transcription
      const response = await fetch('http://localhost:5000/api/transcribe', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          audioData: base64Audio,
          mimeType: 'audio/webm'
        })
      });

      const result = await response.json();
      
      if (response.ok && result.success) {
        const transcribedText = result.transcript;
        setTranscript(transcribedText);
        setDescription(prev => (prev ? prev + ' ' + transcribedText : transcribedText));
        toast.success('Audio transcribed successfully!', { id: 'transcription' });
      } else {
        throw new Error(result.message || 'Transcription failed');
      }
    } catch (error) {
      console.error('Transcription error:', error);
      toast.error('Failed to transcribe audio. Please try again.', { id: 'transcription' });
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (err) {
        console.warn('Speech recognition stop failed', err);
      }
      recognitionRef.current = null;
    }
  };

  const toggleRecording = () => {
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  };


  const handleUploadClick = () => fileInputRef.current?.click();
  const handleTakePhotoClick = () => cameraInputRef.current?.click();

  const nextStep = () => {
    if (currentStep < steps.length) {
      setCurrentStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      if (mediaStreamRef.current) mediaStreamRef.current.getTracks().forEach(t => t.stop());
      if (recognitionRef.current) {
        try { recognitionRef.current.stop(); } catch (e) {}
      }
    };
  }, []);

  // --- Media upload logic ---
  const handleFilesSelected = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files && files.length > 0) {
      setUploadedFiles(prev => [...prev, ...Array.from(files)]);
    }
  };

  const handleRemoveFile = (index: number) => {
    setUploadedFiles(prev => prev.filter((_, i) => i !== index));
  };

  // --- Submit ---
  const handleSubmit = async () => {
    if (!user) {
      toast.error('Please log in to submit an issue');
      return;
    }
    
    if (!issueType) {
      toast.error('Please select an issue category');
      setCurrentStep(1);
      return;
    }
    
    // Validate that user can submit this category
    if (!canUserSubmitCategory(user.role, user.department, issueType)) {
      toast.error('You are not authorized to submit issues in this category');
      setCurrentStep(1);
      return;
    }

    if (!location) {
      toast.error('Please set your location');
      setCurrentStep(2);
      return;
    }

    if (!description || description.trim().length < 10) {
      toast.error('Please provide a detailed description (at least 10 characters)');
      setCurrentStep(3);
      return;
    }

    // Generate ticket IDs
    const { citizenTicketId, issueTicketId } = generateTicketIds(issueType);

    try {
      // Create FormData for file uploads
      const formData = new FormData();
      
      // Add basic issue data
      const selectedCategory = issueCategories.find(c => c.id === issueType);
      const backendCategory = selectedCategory ? selectedCategory.backendCategory : getBackendCategory(issueType, user?.department);
      
      formData.append('title', `${selectedCategory?.name || 'Issue'} Report`);
      formData.append('description', description.trim());
      formData.append('category', backendCategory);
      formData.append('severity', severity || 'medium');
      formData.append('status', 'reported');
      formData.append('citizenTicketId', citizenTicketId);
      formData.append('issueTicketId', issueTicketId);
      // Send location in a format backend accepts reliably
      // Backend sanitizer accepts currentLocation as "lat, lng" and converts to [lng, lat]
      formData.append('currentLocation', `${location.latitude}, ${location.longitude}`);

      // Add images if uploaded
      if (uploadedFiles.length > 0) {
        uploadedFiles.forEach((file) => {
          formData.append('images', file);
        });
      }

      const response = await fetch('http://localhost:5000/api/issues', {
        method: 'POST',
        credentials: 'include', // Important: sends auth cookies
        body: formData
      });

      const result = await response.json();

      if (!response.ok) {
        console.error('Submit failed:', result);
        toast.error(`Failed to submit report: ${result.message || 'Unknown error'}`);
        return;
      }

      console.log('Issue created successfully:', result);
      toast.success('Issue report submitted successfully!');
      // Show ticket IDs for user to copy and track
      const created = result?.data?.issue || {};
      setTicketIds({ issueTicketId: created.issueTicketId, citizenTicketId: created.citizenTicketId });
      setShowTicketModal(true);
      
      // Do not reset immediately; wait for user to copy the token. Reset after closing modal.

    } catch (err) {
      console.error('Submit error:', err);
      toast.error('Network error - please check your connection and try again.');
    }
  };

  // --- Render steps ---
  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <div>
            <h2 className="text-2xl font-bold mb-6 text-white">{t('selectIssueCategory')}</h2>
            {!user && (
              <div className="bg-yellow-500/20 border border-yellow-500/50 rounded-xl p-4 mb-6">
                <p className="text-yellow-300 text-sm">Please log in to submit an issue report.</p>
              </div>
            )}
            {user && user.role !== 'citizen' && user.department && (
              <div className="bg-blue-500/20 border border-blue-500/50 rounded-xl p-4 mb-6">
                <p className="text-blue-300 text-sm">
                  <strong>Department:</strong> {user.department} - You can only report issues related to your department.
                </p>
              </div>
            )}
            {issueCategories.length === 0 && user && (
              <div className="bg-red-500/20 border border-red-500/50 rounded-xl p-4 mb-6">
                <p className="text-red-300 text-sm">No categories available for your department. Please contact your administrator.</p>
              </div>
            )}
            <div className="grid md:grid-cols-2 gap-4">
              {issueCategories.map((category) => (
                <motion.div
                  key={category.id}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setIssueType(category.id)}
                  className={`p-6 rounded-xl border-2 cursor-pointer transition-all duration-300 ${
                    issueType === category.id
                      ? 'border-blue-500 bg-blue-500/20'
                      : 'border-white/20 bg-white/5 hover:border-white/30'
                  }`}
                >
                  <div className="text-3xl mb-3">{category.icon}</div>
                  <h3 className="font-semibold text-white mb-2">{category.name}</h3>
                  <p className="text-gray-300 text-sm">{category.description}</p>
                </motion.div>
              ))}
            </div>
          </div>
        );

      case 2:
        return (
          <div>
            <h2 className="text-2xl font-bold mb-6 text-white">{t('markLocation')}</h2>
            <div className="space-y-6">
              {/* Search Bar */}
              <div className="flex gap-3">
                <div className="flex-1 relative">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleSearchLocation()}
                    placeholder="Search for a location..."
                    className="w-full bg-white/10 border border-white/20 rounded-xl p-4 text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                  <Search className="absolute right-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                </div>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleSearchLocation}
                  className="bg-blue-500 hover:bg-blue-600 p-4 rounded-xl"
                >
                  <Search className="w-5 h-5" />
                </motion.button>
              </div>

              {/* Leaflet Interactive Map */}
              <div className="relative h-80 rounded-xl overflow-hidden border border-white/20">
                <MapContainer
                  center={[mapCenter.lat, mapCenter.lng]}
                  zoom={mapZoom}
                  style={{ height: '100%', width: '100%' }}
                  className="rounded-xl"
                >
                  <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />
                  <MapController center={mapCenter} zoom={mapZoom} />
                  <MapClickHandler onLocationSelect={handleMapClick} />
                  {location && (
                    <Marker position={[location.latitude, location.longitude]}>
                      <Popup>
                        Selected Location<br />
                        Lat: {location.latitude.toFixed(6)}<br />
                        Lng: {location.longitude.toFixed(6)}
                      </Popup>
                    </Marker>
                  )}
                </MapContainer>
                
                {/* Instructions overlay for empty state */}
                {!location && (
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="text-center bg-black/70 p-4 rounded-lg backdrop-blur-sm">
                      <MapPin className="w-12 h-12 mx-auto mb-2 text-blue-400" />
                      <p className="text-white font-semibold">Click on the map to select location</p>
                      <p className="text-gray-300 text-sm">or use current location button below</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Current Location Button */}
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleUseCurrentLocation}
                className="w-full bg-gradient-to-r from-green-500 to-blue-500 p-4 rounded-xl font-semibold flex items-center justify-center gap-3"
              >
                <MapPin className="w-5 h-5" />
                {t('useCurrentLocation')}
              </motion.button>

              {/* Location Display */}
              {location && (
                <div className="bg-white/10 border border-white/20 rounded-xl p-4">
                  <p className="text-green-400 font-semibold mb-2">📍 Location Selected</p>
                  <p className="text-white text-sm">
                    Latitude: {location.latitude.toFixed(6)}
                  </p>
                  <p className="text-white text-sm">
                    Longitude: {location.longitude.toFixed(6)}
                  </p>
                </div>
              )}
            </div>
          </div>
        );

      case 3:
        return (
          <div>
            <h2 className="text-2xl font-bold mb-6 text-white">{t('issueDetails')}</h2>
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-3">
                  {t('severityLevel')}
                </label>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {severityLevels.map((level) => (
                    <motion.div
                      key={level.id}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => setSeverity(level.id)}
                      className={`p-4 rounded-xl cursor-pointer transition-all duration-300 ${
                        severity === level.id ? 'ring-2 ring-white/50' : 'hover:ring-2 hover:ring-white/30'
                      }`}
                    >
                      <div className={`w-6 h-6 ${level.color} rounded-full mb-2`}></div>
                      <div className="font-semibold text-white text-sm">{level.name}</div>
                      <div className="text-gray-400 text-xs">{level.description}</div>
                    </motion.div>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-3">
                  {t('description')}
                </label>
                <textarea
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full bg-white/10 border border-white/20 rounded-xl p-4 text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder={t('description')}
                />
              </div>

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={toggleRecording}
                className={`w-full p-4 rounded-xl font-semibold flex items-center justify-center gap-3 ${
                  isRecording 
                    ? 'bg-gradient-to-r from-red-500 to-red-600' 
                    : 'bg-gradient-to-r from-purple-500 to-pink-500'
                }`}
              >
                <Mic className="w-5 h-5" />
                {isRecording ? 'Stop Recording' : 'Record Voice Description'}
              </motion.button>
              
              {transcript && (
                <div className="bg-white/10 border border-white/20 rounded-xl p-4">
                  <p className="text-sm text-gray-300 mb-2">Voice Transcript:</p>
                  <p className="text-white text-sm">{transcript}</p>
                </div>
              )}
            </div>
          </div>
        );

      



      case 4:
        return (
          <div>
            <h2 className="text-2xl font-bold mb-6 text-white">{t('uploadMedia')}</h2>
            <div className="space-y-6">
              <div className="border-2 border-dashed border-white/30 rounded-xl p-8 text-center hover:border-white/50 transition-colors">
                <Upload className="w-16 h-16 mx-auto mb-4 text-gray-400" />
                <p className="text-gray-300 mb-2">{t('dragDropHint')}</p>
                <p className="text-sm text-gray-400">{t('supportsHint')}</p>
              </div>

              {/* Hidden inputs */}
              <input
                type="file"
                accept="image/*,video/*"
                ref={fileInputRef}
                className="hidden"
                onChange={handleFilesSelected}
              />
              <input
                type="file"
                accept="image/*"
                capture="environment"
                ref={cameraInputRef}
                className="hidden"
                onChange={handleFilesSelected}
              />

              <div className="grid md:grid-cols-2 gap-4">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleTakePhotoClick}
                  className="bg-gradient-to-r from-blue-500 to-cyan-500 p-4 rounded-xl font-semibold flex items-center justify-center gap-3"
                >
                  <Camera className="w-5 h-5" />
                  {t('takePhoto')}
                </motion.button>

                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleUploadClick}
                  className="bg-gradient-to-r from-purple-500 to-pink-500 p-4 rounded-xl font-semibold flex items-center justify-center gap-3"
                >
                  <Upload className="w-5 h-5" />
                  {t('uploadFromDevice')}
                </motion.button>
              </div>

              {uploadedFiles.length > 0 && (
                <div className="mt-6 grid grid-cols-2 md:grid-cols-3 gap-4">
                  {uploadedFiles.map((file, index) => {
                    const url = URL.createObjectURL(file);
                    const isVideo = file.type.startsWith('video/');
                    return (
                      <div key={index} className="relative group">
                        {isVideo ? (
                          <video src={url} controls className="w-full h-40 object-cover rounded-xl" />
                        ) : (
                          <img src={url} alt={file.name} className="w-full h-40 object-cover rounded-xl" />
                        )}
                        <button
                          onClick={() => handleRemoveFile(index)}
                          className="absolute top-2 right-2 bg-black/60 p-1 rounded-full text-white opacity-0 group-hover:opacity-100 transition"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        );

      case 5:
        return (
          <div>
            <h2 className="text-2xl font-bold mb-6 text-white">Review Submission</h2>
            <div className="space-y-6">
              <GlassCard className="p-6">
                <h3 className="font-semibold text-white mb-4">Issue Summary</h3>
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-400">Category:</span>
                    <span className="text-white">{
                      (issueCategories.find(c => c.id === issueType)?.name) || (issueType || 'Not selected')
                    }</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Severity:</span>
                    <span className="text-white">{severity || 'Not selected'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Location:</span>
                    <span className="text-white">{location ? `${location.latitude.toFixed(4)}, ${location.longitude.toFixed(4)}` : 'Not set'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Media:</span>
                    <span className="text-white">{uploadedFiles.length} files uploaded</span>
                  </div>
                </div>
              </GlassCard>

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleSubmit}
                className="w-full bg-gradient-to-r from-green-500 to-blue-500 p-4 rounded-xl font-semibold flex items-center justify-center gap-3"
              >
                <CheckCircle className="w-5 h-5" />
                Submit Issue Report
              </motion.button>
            </div>
          </div>
        );
    }
  };

  return (
    <div className="page-content bg-gradient-to-br from-gray-900 to-black p-6 md:p-12">
      <div className="max-w-3xl mx-auto">
        <GlassCard className="p-8">
          {renderStepContent()}


          {/* Navigation */}
          <div className="flex justify-between mt-8">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={prevStep}
              disabled={currentStep === 1}
              className={`flex items-center gap-2 px-6 py-3 rounded-xl font-semibold transition-all ${
                currentStep === 1
                  ? 'bg-gray-600 text-gray-400 cursor-not-allowed'
                  : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              <ArrowLeft className="w-5 h-5" />
              Previous
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={nextStep}
              disabled={currentStep === steps.length}
              className={`flex items-center gap-2 px-6 py-3 rounded-xl font-semibold transition-all ${
                currentStep === steps.length
                  ? 'bg-gray-600 text-gray-400 cursor-not-allowed'
                  : 'bg-gradient-to-r from-blue-500 to-purple-600 text-white'
              }`}
            >
              Next
              <ArrowRight className="w-5 h-5" />
            </motion.button>
          </div>
        </GlassCard>

        {/* Ticket Modal */}
        {showTicketModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70">
            <div className="w-full max-w-md bg-white/10 border border-white/20 rounded-2xl p-6 backdrop-blur-md">
              <h3 className="text-xl font-semibold text-white mb-2">Report Submitted</h3>
              <p className="text-gray-300 text-sm mb-4">Copy your ticket ID to track the status anytime.</p>

              <div className="space-y-3 mb-4">
                {ticketIds.issueTicketId && (
                  <div className="flex items-center justify-between bg-white/5 rounded-xl p-3 border border-white/10">
                    <div>
                      <div className="text-gray-400 text-xs">Issue Ticket ID</div>
                      <div className="text-white font-mono">{ticketIds.issueTicketId}</div>
                    </div>
                    <button
                      onClick={() => navigator.clipboard.writeText(ticketIds.issueTicketId!)}
                      className="text-xs px-3 py-1.5 rounded-lg bg-white/10 border border-white/20 hover:bg-white/15"
                    >
                      Copy
                    </button>
                  </div>
                )}
                {ticketIds.citizenTicketId && (
                  <div className="flex items-center justify-between bg-white/5 rounded-xl p-3 border border-white/10">
                    <div>
                      <div className="text-gray-400 text-xs">Citizen Ticket ID</div>
                      <div className="text-white font-mono">{ticketIds.citizenTicketId}</div>
                    </div>
                    <button
                      onClick={() => navigator.clipboard.writeText(ticketIds.citizenTicketId!)}
                      className="text-xs px-3 py-1.5 rounded-lg bg-white/10 border border-white/20 hover:bg-white/15"
                    >
                      Copy
                    </button>
                  </div>
                )}
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => {
                    const token = ticketIds.issueTicketId || ticketIds.citizenTicketId;
                    if (token) navigate(`/track?token=${encodeURIComponent(token)}`);
                    handleCloseTicketModal();
                  }}
                  className="flex-1 px-4 py-2 rounded-lg bg-blue-500/90 hover:bg-blue-600 text-white"
                >
                  Open Track Status
                </button>
                <button
                  onClick={handleCloseTicketModal}
                  className="px-4 py-2 rounded-lg bg-white/10 border border-white/20 text-white hover:bg-white/15"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};


export default Report;
