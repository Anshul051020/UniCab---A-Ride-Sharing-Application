import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import Map, { Marker, Source, Layer } from 'react-map-gl';
import api from '../utils/api';
import socket from '../utils/socket';
import Chatbot from '../components/Chatbot';

const MAPBOX_TOKEN = 'pk.eyJ1IjoibWFycmlhbnNodWwiLCJhIjoiY204engxbjkwMGdkZjJqcG5pMjN1d2Z4MCJ9.EiL8f-TjC6ho92bTCKShtw';

export default function Home() {
  const navigate = useNavigate();
  const mapRef = useRef();
  
  const [user, setUser] = useState(null);
  const [viewport, setViewport] = useState({
    latitude: 17.4065,
    longitude: 78.4772,
    zoom: 12
  });
  
  const [currentLocation, setCurrentLocation] = useState(null);
  const [destination, setDestination] = useState(null);
  const [destinationInput, setDestinationInput] = useState('');
  const [showChatbot, setShowChatbot] = useState(false);
  const [rideStatus, setRideStatus] = useState(null);
  const [currentRide, setCurrentRide] = useState(null);
  const [route, setRoute] = useState(null);

  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (!userData) {
      navigate('/login');
      return;
    }
    
    const parsedUser = JSON.parse(userData);
    setUser(parsedUser);
    
    // Connect socket
    socket.connect(parsedUser.id, parsedUser.role);
    
    // Get current location
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const location = {
            lat: position.coords.latitude,
            lng: position.coords.longitude
          };
          setCurrentLocation(location);
          setViewport(prev => ({
            ...prev,
            latitude: location.lat,
            longitude: location.lng
          }));
        },
        (error) => {
          console.error('Geolocation error:', error);
        }
      );
    }

    // Socket listeners
    socket.on('ride-accepted', (data) => {
      setRideStatus('Payment pending');
      if (data.paymentLink) {
        window.open(data.paymentLink, '_blank');
      }
    });

    socket.on('ride-confirmed', (data) => {
      setRideStatus('Ride confirmed');
      setCurrentRide(prev => ({ ...prev, otp: data.otp }));
      alert(`Ride confirmed! Share this OTP with driver: ${data.otp}`);
    });

    socket.on('ride-started', () => {
      setRideStatus('Ride in progress');
    });

    socket.on('ride-completed', () => {
      setRideStatus('Ride completed');
      setTimeout(() => {
        setCurrentRide(null);
        setRideStatus(null);
        setDestination(null);
        setDestinationInput('');
      }, 3000);
    });

    return () => {
      socket.off('ride-accepted');
      socket.off('ride-confirmed');
      socket.off('ride-started');
      socket.off('ride-completed');
    };
  }, [navigate]);

  const handleLocationSelect = async (locationName) => {
    setDestinationInput(locationName);
    
    // Geocode the location
    try {
      const response = await fetch(
        `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(locationName)}.json?access_token=${MAPBOX_TOKEN}&limit=1`
      );
      const data = await response.json();
      
      if (data.features && data.features.length > 0) {
        const [lng, lat] = data.features[0].center;
        setDestination({
          lat,
          lng,
          name: data.features[0].place_name
        });
        
        // Calculate route
        if (currentLocation) {
          calculateRoute(currentLocation, { lat, lng });
        }
      }
    } catch (error) {
      console.error('Geocoding error:', error);
    }
  };

  const calculateRoute = async (start, end) => {
    try {
      const response = await fetch(
        `https://api.mapbox.com/directions/v5/mapbox/driving/${start.lng},${start.lat};${end.lng},${end.lat}?geometries=geojson&access_token=${MAPBOX_TOKEN}`
      );
      const data = await response.json();
      
      if (data.routes && data.routes.length > 0) {
        setRoute(data.routes[0].geometry);
        
        // Fit map to route
        const coordinates = data.routes[0].geometry.coordinates;
        const bounds = coordinates.reduce(
          (bounds, coord) => {
            return bounds.extend(coord);
          },
          new mapboxgl.LngLatBounds(coordinates[0], coordinates[0])
        );
        
        if (mapRef.current) {
          mapRef.current.fitBounds(bounds, { padding: 50 });
        }
      }
    } catch (error) {
      console.error('Route calculation error:', error);
    }
  };

  const handleBookRide = async () => {
    if (!currentLocation || !destination) {
      alert('Please set your destination');
      return;
    }

    try {
      // Calculate distance
      const distance = getDistance(
        currentLocation.lat,
        currentLocation.lng,
        destination.lat,
        destination.lng
      );

      const response = await api.post('/api/rides/book', {
        source: {
          lat: currentLocation.lat,
          lng: currentLocation.lng,
          name: 'Current Location'
        },
        destination: destination,
        distance: distance
      });

      if (response.data.success) {
        setCurrentRide(response.data.ride);
        setRideStatus('Searching for driver...');
      }
    } catch (error) {
      console.error('Booking error:', error);
      alert('Failed to book ride. Please try again.');
    }
  };

  const getDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    socket.disconnect();
    navigate('/login');
  };

  return (
    <div className="relative h-screen w-screen">
      {/* Map */}
      <Map
        ref={mapRef}
        {...viewport}
        onMove={evt => setViewport(evt.viewState)}
        style={{ width: '100%', height: '100%' }}
        mapStyle="mapbox://styles/mapbox/streets-v12"
        mapboxAccessToken={MAPBOX_TOKEN}
      >
        {/* Current Location Marker */}
        {currentLocation && (
          <Marker latitude={currentLocation.lat} longitude={currentLocation.lng}>
            <div className="w-4 h-4 bg-blue-600 rounded-full border-4 border-white shadow-lg"></div>
          </Marker>
        )}

        {/* Destination Marker */}
        {destination && (
          <Marker latitude={destination.lat} longitude={destination.lng}>
            <div className="text-3xl">📍</div>
          </Marker>
        )}

        {/* Route Line */}
        {route && (
          <Source type="geojson" data={route}>
            <Layer
              id="route"
              type="line"
              paint={{
                'line-color': '#3b82f6',
                'line-width': 5,
                'line-opacity': 0.75
              }}
            />
          </Source>
        )}
      </Map>

      {/* Top Bar */}
      <div className="absolute top-0 left-0 right-0 p-4 bg-gradient-to-b from-black/50 to-transparent">
        <div className="flex items-center justify-between text-white">
          <div>
            <h2 className="text-xl font-bold">Hi, {user?.name}! 👋</h2>
            <p className="text-sm text-gray-200">Where to today?</p>
          </div>
          <button
            onClick={handleLogout}
            className="bg-white/20 hover:bg-white/30 px-4 py-2 rounded-lg backdrop-blur-sm transition-colors"
          >
            Logout
          </button>
        </div>
      </div>

      {/* Ride Status */}
      {rideStatus && (
        <div className="absolute top-24 left-4 right-4 bg-blue-600 text-white p-4 rounded-lg shadow-lg">
          <p className="font-semibold">{rideStatus}</p>
          {currentRide?.otp && (
            <p className="text-sm mt-1">OTP: {currentRide.otp}</p>
          )}
        </div>
      )}

      {/* Bottom Panel */}
      <div className="absolute bottom-0 left-0 right-0 bg-white rounded-t-3xl shadow-2xl p-6">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Where are you going?
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={destinationInput}
                onChange={(e) => setDestinationInput(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    handleLocationSelect(destinationInput);
                  }
                }}
                placeholder="Enter destination"
                className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
              />
              <button
                onClick={() => handleLocationSelect(destinationInput)}
                className="bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-700 transition-colors"
              >
                Set
              </button>
            </div>
          </div>

          {destination && (
            <div className="bg-blue-50 p-4 rounded-lg">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Estimated Fare</p>
                  <p className="text-2xl font-bold text-blue-600">
                    ₹{Math.round(getDistance(
                      currentLocation?.lat || 0,
                      currentLocation?.lng || 0,
                      destination.lat,
                      destination.lng
                    ) * 20)}
                  </p>
                </div>
                <button
                  onClick={handleBookRide}
                  disabled={!!currentRide}
                  className="bg-blue-600 text-white px-8 py-3 rounded-lg font-semibold hover:bg-blue-700 disabled:bg-gray-400 transition-colors"
                >
                  {currentRide ? 'Booking...' : 'Book Ride'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* AI Chatbot FAB */}
      <button
        onClick={() => setShowChatbot(true)}
        className="fixed bottom-32 right-6 w-16 h-16 bg-blue-600 text-white rounded-full shadow-2xl hover:bg-blue-700 transition-all hover:scale-110 flex items-center justify-center"
      >
        <span className="text-3xl">🤖</span>
      </button>

      {/* Chatbot Modal */}
      {showChatbot && (
        <Chatbot
          onLocationSelect={handleLocationSelect}
          onClose={() => setShowChatbot(false)}
        />
      )}
    </div>
  );
}
