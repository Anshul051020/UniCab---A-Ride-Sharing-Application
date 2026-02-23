import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import Map, { Marker, Source, Layer } from 'react-map-gl';
import api from '../utils/api';
import socket from '../utils/socket';

const MAPBOX_TOKEN = 'pk.eyJ1IjoibWFycmlhbnNodWwiLCJhIjoiY204engxbjkwMGdkZjJqcG5pMjN1d2Z4MCJ9.EiL8f-TjC6ho92bTCKShtw';

export default function Home() {
  const navigate = useNavigate();
  const mapRef = useRef();
  const locationInterval = useRef();
  
  const [user, setUser] = useState(null);
  const [viewport, setViewport] = useState({
    latitude: 17.4065,
    longitude: 78.4772,
    zoom: 12
  });
  
  const [currentLocation, setCurrentLocation] = useState(null);
  const [isOnline, setIsOnline] = useState(false);
  const [rideRequest, setRideRequest] = useState(null);
  const [activeRide, setActiveRide] = useState(null);
  const [route, setRoute] = useState(null);

  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (!userData) {
      navigate('/login');
      return;
    }
    
    const parsedUser = JSON.parse(userData);
    if (parsedUser.role !== 'driver') {
      alert('This app is for drivers only!');
      navigate('/login');
      return;
    }
    
    setUser(parsedUser);
    socket.connect(parsedUser.id, parsedUser.role);
    
    // Get current location
    updateLocation();
    
    // Socket listeners
    socket.on('new-ride-request', (data) => {
      setRideRequest(data);
      // Play notification sound
      new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBSuBzvLZiTYKEmez7O+nRgcpft3xwXcpBSp+z/L...').play().catch(() => {});
    });

    socket.on('ride-started', () => {
      if (activeRide) {
        alert('Ride started! Navigate to destination.');
      }
    });

    socket.on('ride-completed', () => {
      setActiveRide(null);
      setRideRequest(null);
      setRoute(null);
      alert('Ride completed! Great job! 🎉');
    });

    return () => {
      socket.off('new-ride-request');
      socket.off('ride-started');
      socket.off('ride-completed');
      if (locationInterval.current) {
        clearInterval(locationInterval.current);
      }
    };
  }, [navigate]);

  const updateLocation = () => {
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
          
          // Send location to server if online
          if (isOnline) {
            api.post('/api/users/update-location', location);
            socket.emit('update-location', {
              userId: user?.id,
              ...location
            });
          }
        },
        (error) => console.error('Geolocation error:', error)
      );
    }
  };

  const handleToggleOnline = async () => {
    try {
      const response = await api.post('/api/users/toggle-availability');
      
      if (response.data.success) {
        const newStatus = response.data.isAvailable;
        setIsOnline(newStatus);
        
        if (newStatus) {
          // Start location updates every 10 seconds
          locationInterval.current = setInterval(updateLocation, 10000);
          alert('You are now online! 🟢');
        } else {
          // Stop location updates
          if (locationInterval.current) {
            clearInterval(locationInterval.current);
          }
          alert('You are now offline 🔴');
        }
      }
    } catch (error) {
      console.error('Toggle error:', error);
      alert('Failed to toggle availability');
    }
  };

  const handleAcceptRide = async () => {
    try {
      const response = await api.post('/api/rides/accept', {
        rideId: rideRequest.rideId
      });
      
      if (response.data.success) {
        setActiveRide(response.data.ride);
        setRideRequest(null);
        alert('Ride accepted! Payment link sent to rider.');
        
        // Calculate route to pickup
        if (currentLocation && response.data.ride.source) {
          calculateRoute(
            currentLocation,
            response.data.ride.source
          );
        }
      }
    } catch (error) {
      console.error('Accept error:', error);
      alert('Failed to accept ride');
    }
  };

  const handleRejectRide = () => {
    setRideRequest(null);
    alert('Ride rejected');
  };

  const calculateRoute = async (start, end) => {
    try {
      const response = await fetch(
        `https://api.mapbox.com/directions/v5/mapbox/driving/${start.lng},${start.lat};${end.lng},${end.lat}?geometries=geojson&access_token=${MAPBOX_TOKEN}`
      );
      const data = await response.json();
      
      if (data.routes && data.routes.length > 0) {
        setRoute(data.routes[0].geometry);
      }
    } catch (error) {
      console.error('Route error:', error);
    }
  };

  const handleStartRide = async () => {
    const otp = prompt('Enter the OTP from rider:');
    if (!otp) return;

    try {
      const response = await api.post('/api/rides/start', {
        rideId: activeRide._id,
        otp
      });
      
      if (response.data.success) {
        alert('Ride started! Navigate to destination.');
        // Calculate route to destination
        if (currentLocation && activeRide.destination) {
          calculateRoute(currentLocation, activeRide.destination);
        }
      }
    } catch (error) {
      console.error('Start error:', error);
      alert('Invalid OTP or failed to start ride');
    }
  };

  const handleCompleteRide = async () => {
    if (!confirm('Mark ride as completed?')) return;

    try {
      const response = await api.post('/api/rides/complete', {
        rideId: activeRide._id
      });
      
      if (response.data.success) {
        setActiveRide(null);
        setRoute(null);
        alert('Ride completed successfully! 🎉');
      }
    } catch (error) {
      console.error('Complete error:', error);
      alert('Failed to complete ride');
    }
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
        {/* Driver Location */}
        {currentLocation && (
          <Marker latitude={currentLocation.lat} longitude={currentLocation.lng}>
            <div className="relative">
              <div className={`w-12 h-12 rounded-full border-4 border-white shadow-lg flex items-center justify-center text-2xl ${
                isOnline ? 'bg-green-500' : 'bg-gray-400'
              }`}>
                🚗
              </div>
              {isOnline && (
                <div className="absolute -top-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-white animate-pulse"></div>
              )}
            </div>
          </Marker>
        )}

        {/* Pickup/Destination Markers */}
        {activeRide && (
          <>
            <Marker latitude={activeRide.source.lat} longitude={activeRide.source.lng}>
              <div className="text-3xl">📍</div>
            </Marker>
            <Marker latitude={activeRide.destination.lat} longitude={activeRide.destination.lng}>
              <div className="text-3xl">🏁</div>
            </Marker>
          </>
        )}

        {/* Route */}
        {route && (
          <Source type="geojson" data={route}>
            <Layer
              id="route"
              type="line"
              paint={{
                'line-color': '#10b981',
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
            <h2 className="text-xl font-bold">Driver: {user?.name} 🚗</h2>
            <p className={`text-sm ${isOnline ? 'text-green-300' : 'text-gray-300'}`}>
              {isOnline ? '🟢 Online' : '🔴 Offline'}
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleToggleOnline}
              className={`px-6 py-2 rounded-lg font-semibold transition-colors ${
                isOnline 
                  ? 'bg-red-500 hover:bg-red-600' 
                  : 'bg-green-500 hover:bg-green-600'
              } text-white`}
            >
              {isOnline ? 'Go Offline' : 'Go Online'}
            </button>
            <button
              onClick={handleLogout}
              className="bg-white/20 hover:bg-white/30 px-4 py-2 rounded-lg backdrop-blur-sm transition-colors"
            >
              Logout
            </button>
          </div>
        </div>
      </div>

      {/* Ride Request Modal */}
      {rideRequest && !activeRide && (
        <div className="absolute inset-0 bg-black/50 flex items-end">
          <div className="bg-white w-full rounded-t-3xl p-6 shadow-2xl">
            <h3 className="text-2xl font-bold mb-4">🚨 New Ride Request!</h3>
            <div className="space-y-3 mb-6">
              <div className="flex justify-between">
                <span className="text-gray-600">Rider:</span>
                <span className="font-semibold">{rideRequest.riderName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Pickup:</span>
                <span className="font-semibold">{rideRequest.source.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Destination:</span>
                <span className="font-semibold">{rideRequest.destination.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Distance:</span>
                <span className="font-semibold">{rideRequest.distance.toFixed(1)} km</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Fare:</span>
                <span className="font-bold text-green-600 text-xl">₹{rideRequest.fare}</span>
              </div>
            </div>
            <div className="flex gap-3">
              <button
                onClick={handleAcceptRide}
                className="flex-1 bg-green-600 text-white py-4 rounded-lg font-semibold hover:bg-green-700"
              >
                ✅ Accept Ride
              </button>
              <button
                onClick={handleRejectRide}
                className="flex-1 bg-red-600 text-white py-4 rounded-lg font-semibold hover:bg-red-700"
              >
                ❌ Reject
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Active Ride Panel */}
      {activeRide && (
        <div className="absolute bottom-0 left-0 right-0 bg-white rounded-t-3xl shadow-2xl p-6">
          <h3 className="text-xl font-bold mb-4">
            {activeRide.status === 'CONFIRMED' ? '📍 Active Ride' : '🚗 Ride in Progress'}
          </h3>
          <div className="space-y-2 mb-4">
            <div className="flex justify-between">
              <span className="text-gray-600">Status:</span>
              <span className="font-semibold">{activeRide.status}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Destination:</span>
              <span className="font-semibold">{activeRide.destination.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Fare:</span>
              <span className="font-bold text-green-600">₹{activeRide.fare}</span>
            </div>
          </div>
          
          {activeRide.status === 'CONFIRMED' && (
            <button
              onClick={handleStartRide}
              className="w-full bg-blue-600 text-white py-4 rounded-lg font-semibold hover:bg-blue-700"
            >
              🔑 Start Ride (Enter OTP)
            </button>
          )}
          
          {activeRide.status === 'STARTED' && (
            <button
              onClick={handleCompleteRide}
              className="w-full bg-green-600 text-white py-4 rounded-lg font-semibold hover:bg-green-700"
            >
              ✅ Complete Ride
            </button>
          )}
        </div>
      )}
    </div>
  );
}
