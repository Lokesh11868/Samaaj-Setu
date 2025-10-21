import { useState, lazy, Suspense } from 'react';
import { toast } from 'react-hot-toast';

// Lazy-load the LocationAssistant component
const LocationAssistant = lazy(() => import('../components/LocationAssistant'));

const TestLocationPage = () => {
  const [selectedLocation, setSelectedLocation] = useState<{
    lat: number;
    lng: number;
    address: string;
  } | null>(null);

  const handleLocationSelect = (lat: number, lng: number, address: string) => {
    setSelectedLocation({ lat, lng, address });
    toast.success(`Location selected: ${address}`);
  };

  return (
    <div className="min-h-screen bg-gray-100 dark:bg-gray-900 p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-8">
          Location Assistant Test
        </h1>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden">
            <div className="p-4 border-b border-gray-200 dark:border-gray-700">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                Interactive Assistant
              </h2>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Try saying or typing a location
              </p>
            </div>
            <div className="h-[600px]">
              <Suspense fallback={<div className="flex items-center justify-center h-full">Loading assistant…</div>}>
                <LocationAssistant 
                  onLocationSelect={handleLocationSelect}
                />
              </Suspense>
            </div>
          </div>
          
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden">
            <div className="p-4 border-b border-gray-200 dark:border-gray-700">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                Selected Location
              </h2>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {selectedLocation ? 'Location details' : 'No location selected yet'}
              </p>
            </div>
            <div className="p-6">
              {selectedLocation ? (
                <div className="space-y-4">
                  <div>
                    <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Address</h3>
                    <p className="mt-1 text-gray-900 dark:text-white">
                      {selectedLocation.address}
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Latitude</h3>
                      <p className="mt-1 text-gray-900 dark:text-white">
                        {selectedLocation.lat.toFixed(6)}
                      </p>
                    </div>
                    <div>
                      <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Longitude</h3>
                      <p className="mt-1 text-gray-900 dark:text-white">
                        {selectedLocation.lng.toFixed(6)}
                      </p>
                    </div>
                  </div>
                  <div className="mt-6 h-64 rounded-lg overflow-hidden">
                    <Suspense fallback={<div className="flex items-center justify-center h-full">Loading assistant…</div>}>
                      <LocationAssistant 
                        onLocationSelect={handleLocationSelect}
                      />
                    </Suspense>
                  </div>
                </div>
              ) : (
                <div className="text-center py-12">
                  <p className="text-gray-500 dark:text-gray-400">
                    Use the assistant to select a location
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
        
        <div className="mt-8 bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden">
          <div className="p-4 border-b border-gray-200 dark:border-gray-700">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
              How to Use
            </h2>
          </div>
          <div className="p-6 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-3">Voice Input</h3>
                <ol className="list-decimal list-inside space-y-2 text-gray-700 dark:text-gray-300">
                  <li>Click the microphone button</li>
                  <li>Speak a location (e.g., "Eiffel Tower" or "123 Main St, New York")</li>
                  <li>The assistant will find and display the location on the map</li>
                  <li>Click on the map to select a different location if needed</li>
                </ol>
              </div>
              <div>
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-3">Text Input</h3>
                <ol className="list-decimal list-inside space-y-2 text-gray-700 dark:text-gray-300">
                  <li>Type a location in the input field</li>
                  <li>Press Enter or click the send button</li>
                  <li>The assistant will find and display the location on the map</li>
                  <li>Click on the map to select a different location if needed</li>
                </ol>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TestLocationPage;
