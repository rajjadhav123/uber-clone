import React, { useContext, useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { CaptainDataContext } from '../context/CaptainContext';
import { SocketContext } from '../context/SocketContext';

const CaptainHome = () => {
  const navigate = useNavigate();
  const { captain } = useContext(CaptainDataContext);
  const { socket } = useContext(SocketContext);
  
  const [newRide, setNewRide] = useState(null);
  const [acceptedRide, setAcceptedRide] = useState(null);
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [locationStatus, setLocationStatus] = useState('Requesting...');
  const [currentLocation, setCurrentLocation] = useState(null);
  const [showLocationPrompt, setShowLocationPrompt] = useState(false);

  // Google Maps refs
  const mapRef = useRef(null);
  const googleMapRef = useRef(null);
  const pickupMarkerRef = useRef(null);
  const destMarkerRef = useRef(null);
  const captainMarkerRef = useRef(null);
  const directionsRendererRef = useRef(null);

  // Initialize Google Maps
  useEffect(() => {
    if (!window.google && acceptedRide) {
      const script = document.createElement('script');
      script.src = `https://maps.googleapis.com/maps/api/js?key=${import.meta.env.VITE_GOOGLE_MAPS_API_KEY}&libraries=places`;
      script.async = true;
      script.defer = true;
      script.onload = initMap;
      document.head.appendChild(script);
    } else if (acceptedRide) {
      initMap();
    }
  }, [acceptedRide]);

  const initMap = () => {
    if (!mapRef.current || !window.google || !acceptedRide) return;

    const defaultCenter = currentLocation || { lat: 19.076, lng: 72.8777 };

    googleMapRef.current = new window.google.maps.Map(mapRef.current, {
      center: defaultCenter,
      zoom: 13,
      zoomControl: true,
      mapTypeControl: false,
      streetViewControl: false,
      fullscreenControl: false,
    });

    directionsRendererRef.current = new window.google.maps.DirectionsRenderer({
      map: googleMapRef.current,
      suppressMarkers: true,
      polylineOptions: {
        strokeColor: '#10B981',
        strokeWeight: 5,
      }
    });

    updateMapRoute();
  };

  const updateMapRoute = () => {
    if (!googleMapRef.current || !window.google || !acceptedRide) return;

    const directionsService = new window.google.maps.DirectionsService();
    
    directionsService.route(
      {
        origin: acceptedRide.pickup,
        destination: acceptedRide.destination,
        travelMode: window.google.maps.TravelMode.DRIVING,
      },
      (result, status) => {
        if (status === 'OK') {
          directionsRendererRef.current.setDirections(result);
          
          const route = result.routes[0];
          const startLocation = route.legs[0].start_location;
          const endLocation = route.legs[0].end_location;

          pickupMarkerRef.current = new window.google.maps.Marker({
            position: startLocation,
            map: googleMapRef.current,
            label: { text: 'A', color: 'white', fontSize: '14px', fontWeight: 'bold' },
            icon: {
              path: window.google.maps.SymbolPath.CIRCLE,
              scale: 20,
              fillColor: '#10B981',
              fillOpacity: 1,
              strokeColor: '#ffffff',
              strokeWeight: 3,
            },
            title: 'Pickup'
          });

          destMarkerRef.current = new window.google.maps.Marker({
            position: endLocation,
            map: googleMapRef.current,
            label: { text: 'B', color: 'white', fontSize: '14px', fontWeight: 'bold' },
            icon: {
              path: window.google.maps.SymbolPath.CIRCLE,
              scale: 20,
              fillColor: '#EF4444',
              fillOpacity: 1,
              strokeColor: '#ffffff',
              strokeWeight: 3,
            },
            title: 'Destination'
          });
        }
      }
    );
  };

  // Update captain marker
  useEffect(() => {
    if (!googleMapRef.current || !window.google || !currentLocation || !acceptedRide) return;

    if (captainMarkerRef.current) {
      captainMarkerRef.current.setPosition(currentLocation);
    } else {
      captainMarkerRef.current = new window.google.maps.Marker({
        position: currentLocation,
        map: googleMapRef.current,
        icon: {
          url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(`
            <svg width="40" height="40" viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg">
              <circle cx="20" cy="20" r="18" fill="#10B981" stroke="#ffffff" stroke-width="2"/>
              <path d="M20 10 L30 25 L20 22 L10 25 Z" fill="#ffffff"/>
            </svg>
          `),
          scaledSize: new window.google.maps.Size(40, 40),
          anchor: new window.google.maps.Point(20, 20)
        },
        title: 'Your Location'
      });
    }
  }, [currentLocation, acceptedRide]);

  // LOCATION TRACKING
  useEffect(() => {
    if (!socket || !captain) return;

    let watchId;

    const startLocationTracking = () => {
      if (!navigator.geolocation) {
        setLocationStatus('❌ Geolocation not supported');
        console.error('Geolocation is not supported by this browser');
        return;
      }

      console.log('📍 Requesting location permission...');

      navigator.geolocation.getCurrentPosition(
        (position) => {
          const location = {
            lat: position.coords.latitude,
            lng: position.coords.longitude
          };
          
          setCurrentLocation(location);
          setLocationStatus('✅ Location active');
          setShowLocationPrompt(false);
          
          console.log('📍 Initial location:', location);
          
          socket.emit('update-location-captain', {
            userId: captain._id,
            location: location
          });

          watchId = navigator.geolocation.watchPosition(
            (position) => {
              const newLocation = {
                lat: position.coords.latitude,
                lng: position.coords.longitude
              };
              
              setCurrentLocation(newLocation);
              
              socket.emit('update-location-captain', {
                userId: captain._id,
                location: newLocation
              });
            },
            (error) => {
              console.error('Location watch error:', error);
              handleLocationError(error);
            },
            {
              enableHighAccuracy: true,
              timeout: 10000,
              maximumAge: 5000
            }
          );
        },
        (error) => {
          console.error('Initial location error:', error);
          handleLocationError(error);
        },
        {
          enableHighAccuracy: true,
          timeout: 5000,
          maximumAge: 0
        }
      );
    };

    const handleLocationError = (error) => {
      switch(error.code) {
        case error.PERMISSION_DENIED:
          setLocationStatus('❌ Location permission denied');
          setShowLocationPrompt(true);
          break;
        case error.POSITION_UNAVAILABLE:
          setLocationStatus('⚠️ Location unavailable');
          break;
        case error.TIMEOUT:
          setLocationStatus('⚠️ Location request timeout');
          break;
        default:
          setLocationStatus(`❌ ${error.message}`);
      }
    };

    startLocationTracking();

    return () => {
      if (watchId) {
        navigator.geolocation.clearWatch(watchId);
      }
    };
  }, [socket, captain]);

  // SOCKET SETUP - FIXED!
  useEffect(() => {
    if (!socket || !captain || !captain._id) {
      console.log('⚠️ Waiting for socket or captain...');
      return;
    }

    console.log('🔌 Setting up socket listeners...');
    console.log('   Socket ID:', socket.id);
    console.log('   Captain ID:', captain._id);
    console.log('   Socket connected:', socket.connected);

    // Function to join - FIXED THE TYPO!
    const joinAsCaptain = () => {
      console.log('📡 Sending join event...');
      socket.emit('join', {
        userId: captain._id,
        userType: 'captain'
      });
    };

    // Join immediately if connected
    if (socket.connected) {
      joinAsCaptain();
    }

    // Listen for connection
    socket.on('connect', () => {
      console.log('✅ Socket connected:', socket.id);
      joinAsCaptain();
    });

    // Listen for join success
    socket.on('join-success', (data) => {
      console.log('✅ Join successful:', data);
    });

    socket.on('join-error', (error) => {
      console.error('❌ Join error:', error);
    });

    // Listen for new rides
    socket.on('new-ride', (data) => {
      console.log('🚨 NEW RIDE RECEIVED:', data);
      setNewRide(data);
      
      // Notifications
      try {
        if (Notification.permission === 'granted') {
          new Notification('New Ride Request!', {
            body: `Fare: ₹${data.fare} | From ${data.pickup.substring(0, 30)}...`,
            requireInteraction: true
          });
        }
        
        // Play sound
        const audio = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBTGH0fPTgjMGHm7A7+OZSA');
        audio.play().catch(err => console.log('Audio play failed:', err));
      } catch (error) {
        console.log('Notification error:', error);
      }
    });

    socket.on('ride-cancelled', (data) => {
      console.log('❌ Ride cancelled:', data);
      alert('Ride was cancelled by the user');
      setNewRide(null);
      setAcceptedRide(null);
    });

    // Request notification permission
    if (Notification.permission === 'default') {
      Notification.requestPermission();
    }

    // Cleanup
    return () => {
      console.log('🧹 Cleaning up socket listeners');
      socket.off('connect');
      socket.off('join-success');
      socket.off('join-error');
      socket.off('new-ride');
      socket.off('ride-cancelled');
    };
  }, [socket, captain]);

  const handleAcceptRide = async () => {
    if (!newRide) return;

    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${import.meta.env.VITE_BASE_URL}/rides/confirm`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          rideId: newRide._id
        })
      });

      const data = await response.json();
      if (response.ok) {
        console.log('✅ Ride accepted:', data);
        setAcceptedRide(data);
        setNewRide(null);
      } else {
        alert(data.message || 'Failed to accept ride');
      }
    } catch (error) {
      console.error('Error accepting ride:', error);
      alert('Failed to accept ride');
    } finally {
      setLoading(false);
    }
  };

  const handleRejectRide = () => {
    setNewRide(null);
  };

  const handleStartRide = async () => {
    if (!acceptedRide || !otp) {
      alert('Please enter OTP');
      return;
    }

    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(
        `${import.meta.env.VITE_BASE_URL}/rides/start-ride?rideId=${acceptedRide._id}&otp=${otp}`,
        {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        }
      );

      const data = await response.json();
      if (response.ok) {
        console.log('✅ Ride started:', data);
        setAcceptedRide(data);
      } else {
        alert(data.message || 'Invalid OTP or failed to start ride');
      }
    } catch (error) {
      console.error('Error starting ride:', error);
      alert('Failed to start ride');
    } finally {
      setLoading(false);
    }
  };

  const handleEndRide = async () => {
    if (!acceptedRide) return;

    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${import.meta.env.VITE_BASE_URL}/rides/end-ride`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          rideId: acceptedRide._id
        })
      });

      const data = await response.json();
      if (response.ok) {
        console.log('✅ Ride ended:', data);
        alert(`Ride completed! Fare: ₹${data.fare}`);
        setAcceptedRide(null);
        setOtp('');
      } else {
        alert(data.message || 'Failed to end ride');
      }
    } catch (error) {
      console.error('Error ending ride:', error);
      alert('Failed to end ride');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-gray-50">
      {/* Map Section */}
      {acceptedRide && (
        <div className="h-3/5 w-full relative">
          <div ref={mapRef} className="w-full h-full"></div>
          
          <div className="absolute top-0 left-0 right-0 bg-gradient-to-b from-black/70 via-black/40 to-transparent p-5 pb-8">
            <div className="flex justify-between items-center">
              <div>
                <h1 className="text-3xl font-bold text-white drop-shadow-2xl">Captain</h1>
                {captain && (
                  <p className="text-sm text-white/90 mt-1">
                    {captain.fullname?.firstname} {captain.fullname?.lastname}
                  </p>
                )}
              </div>
              <button
                onClick={() => navigate('/captain/logout')}
                className="px-4 py-2 bg-white text-black rounded-full hover:bg-gray-100 transition shadow-lg font-medium"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Panel */}
      <div className={`${acceptedRide ? 'h-2/5' : 'h-full'} bg-white overflow-y-auto ${acceptedRide ? 'rounded-t-3xl shadow-2xl -mt-6 relative z-10' : ''}`}>
        <div className="p-5">
          {/* Header Card */}
          {!acceptedRide && (
            <div className="bg-gradient-to-br from-gray-900 to-gray-700 rounded-3xl shadow-2xl p-6 mb-5">
              <div className="flex justify-between items-center mb-4">
                <h1 className="text-3xl font-bold text-white">Captain</h1>
                <button
                  onClick={() => navigate('/captain/logout')}
                  className="px-4 py-2 bg-white text-black rounded-full hover:bg-gray-100 transition font-medium"
                >
                  Logout
                </button>
              </div>

              {captain && (
                <div className="space-y-2">
                  <p className="text-white text-xl font-semibold">
                    {captain.fullname?.firstname} {captain.fullname?.lastname}
                  </p>
                  <p className="text-white/80 text-sm">{captain.email}</p>
                  <div className="flex items-center space-x-3 text-sm text-white/90 mt-3">
                    <span>🚗 {captain.vehicle?.vehicleType?.toUpperCase()}</span>
                    <span>•</span>
                    <span>{captain.vehicle?.color}</span>
                    <span>•</span>
                    <span>{captain.vehicle?.plate}</span>
                  </div>
                  <div className="flex items-center space-x-4 mt-3 text-xs">
                    <div className={`flex items-center space-x-2 ${socket?.connected ? 'text-green-200' : 'text-red-200'}`}>
                      <div className={`w-2 h-2 rounded-full ${socket?.connected ? 'bg-green-200' : 'bg-red-200'} animate-pulse`}></div>
                      <span>{socket?.connected ? 'Connected' : 'Disconnected'}</span>
                    </div>
                    <div className={`flex items-center space-x-2 ${locationStatus.includes('✅') ? 'text-green-200' : 'text-yellow-200'}`}>
                      <span>📍</span>
                      <span>{locationStatus}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Location Prompt */}
          {showLocationPrompt && (
            <div className="bg-yellow-50 border-2 border-yellow-400 rounded-2xl shadow-lg p-6 mb-5">
              <div className="text-center">
                <div className="text-5xl mb-3">📍</div>
                <h3 className="text-xl font-bold text-gray-800 mb-2">Location Access Required</h3>
                <p className="text-gray-600 mb-4 text-sm">
                  Enable location access to receive ride requests.
                </p>
                <button
                  onClick={() => window.location.reload()}
                  className="w-full py-3 bg-green-600 text-white font-semibold rounded-xl hover:bg-green-700"
                >
                  🔄 Enable Location
                </button>
              </div>
            </div>
          )}

          {/* New Ride Request */}
          {newRide && !acceptedRide && (
            <div className="bg-white rounded-3xl shadow-2xl p-6 border-4 border-yellow-400 animate-pulse">
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-2xl font-bold text-gray-900">🚨 New Ride</h2>
                <span className="px-4 py-2 bg-yellow-400 text-yellow-900 rounded-full text-sm font-bold">
                  Pending
                </span>
              </div>

              <div className="space-y-3">
                <div className="p-4 bg-blue-50 rounded-xl">
                  <p className="text-xs text-gray-600 mb-1">Passenger</p>
                  <p className="font-bold text-gray-900">
                    {newRide.user?.fullname?.firstname} {newRide.user?.fullname?.lastname}
                  </p>
                </div>

                <div className="p-4 bg-green-50 rounded-xl">
                  <div className="flex items-start space-x-3">
                    <div className="w-6 h-6 bg-green-600 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                      <span className="text-white font-bold text-xs">A</span>
                    </div>
                    <div className="flex-1">
                      <p className="text-xs text-gray-600 mb-1">Pickup</p>
                      <p className="font-semibold text-gray-900">{newRide.pickup}</p>
                    </div>
                  </div>
                </div>

                <div className="p-4 bg-red-50 rounded-xl">
                  <div className="flex items-start space-x-3">
                    <div className="w-6 h-6 bg-red-600 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                      <span className="text-white font-bold text-xs">B</span>
                    </div>
                    <div className="flex-1">
                      <p className="text-xs text-gray-600 mb-1">Destination</p>
                      <p className="font-semibold text-gray-900">{newRide.destination}</p>
                    </div>
                  </div>
                </div>

                <div className="p-4 bg-green-50 rounded-xl text-center">
                  <p className="text-xs text-gray-600 mb-2">Fare</p>
                  <p className="font-bold text-4xl text-green-600">₹{newRide.fare}</p>
                </div>

                <div className="grid grid-cols-2 gap-3 mt-5">
                  <button
                    onClick={handleRejectRide}
                    disabled={loading}
                    className="py-4 bg-gray-200 text-gray-900 font-bold rounded-xl hover:bg-gray-300 disabled:opacity-50"
                  >
                    Decline
                  </button>
                  <button
                    onClick={handleAcceptRide}
                    disabled={loading}
                    className="py-4 bg-green-600 text-white font-bold rounded-xl hover:bg-green-700 disabled:opacity-50"
                  >
                    {loading ? 'Accepting...' : 'Accept'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Accepted Ride */}
          {acceptedRide && (
            <div className="bg-gradient-to-br from-gray-900 to-gray-700 text-white rounded-3xl p-6 shadow-2xl">
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-2xl font-bold">Current Ride</h2>
                <span className={`px-4 py-2 rounded-full text-sm font-bold ${
                  acceptedRide.status === 'accepted' ? 'bg-yellow-400 text-yellow-900' :
                  acceptedRide.status === 'ongoing' ? 'bg-blue-400 text-blue-900' :
                  'bg-green-400 text-green-900'
                }`}>
                  {acceptedRide.status === 'accepted' && 'Accepted'}
                  {acceptedRide.status === 'ongoing' && 'Ongoing'}
                  {acceptedRide.status === 'completed' && 'Completed'}
                </span>
              </div>

              <div className="space-y-3">
                <div className="bg-white rounded-2xl p-5">
                  <p className="text-xs text-gray-600 mb-2">Passenger</p>
                  <p className="font-bold text-gray-900 text-lg">
                    {acceptedRide.user?.fullname?.firstname} {acceptedRide.user?.fullname?.lastname}
                  </p>
                </div>

                <div className="bg-white/10 backdrop-blur rounded-xl p-4">
                  <div className="flex items-start space-x-3">
                    <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                      <span className="text-white font-bold text-sm">A</span>
                    </div>
                    <div className="flex-1">
                      <p className="text-xs text-white/70 mb-1">Pickup</p>
                      <p className="font-semibold text-white">{acceptedRide.pickup}</p>
                    </div>
                  </div>
                </div>

                <div className="bg-white/10 backdrop-blur rounded-xl p-4">
                  <div className="flex items-start space-x-3">
                    <div className="w-8 h-8 bg-red-500 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                      <span className="text-white font-bold text-sm">B</span>
                    </div>
                    <div className="flex-1">
                      <p className="text-xs text-white/70 mb-1">Destination</p>
                      <p className="font-semibold text-white">{acceptedRide.destination}</p>
                    </div>
                  </div>
                </div>

                <div className="bg-white/10 backdrop-blur rounded-xl p-4 text-center">
                  <p className="text-xs text-white/70 mb-2">Fare</p>
                  <p className="font-bold text-4xl text-white">₹{acceptedRide.fare}</p>
                </div>

                {acceptedRide.status === 'accepted' && (
                  <>
                    <div className="bg-yellow-400 rounded-2xl p-5 text-center mt-4">
                      <p className="text-sm text-yellow-900 font-semibold mb-3">RIDE OTP</p>
                      <p className="font-bold text-5xl text-yellow-900 tracking-widest font-mono mb-3">
                        {acceptedRide.otp}
                      </p>
                      <p className="text-xs text-yellow-800 mb-4">Ask passenger for this code</p>
                      
                      <input
                        type="text"
                        value={otp}
                        onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 4))}
                        placeholder="Enter OTP"
                        maxLength="4"
                        className="w-full p-4 border-2 border-yellow-600 rounded-xl text-center text-3xl font-bold tracking-widest text-gray-900 bg-white"
                      />
                    </div>

                    <button
                      onClick={handleStartRide}
                      disabled={loading || otp.length !== 4}
                      className="w-full py-4 bg-blue-500 text-white font-bold text-lg rounded-xl hover:bg-blue-600 disabled:bg-gray-500 disabled:cursor-not-allowed transition mt-4"
                    >
                      {loading ? 'Starting...' : 'Start Ride'}
                    </button>
                  </>
                )}

                {acceptedRide.status === 'ongoing' && (
                  <button
                    onClick={handleEndRide}
                    disabled={loading}
                    className="w-full py-4 bg-green-500 text-white font-bold text-lg rounded-xl hover:bg-green-600 disabled:bg-gray-500 transition mt-4"
                  >
                    {loading ? 'Ending...' : 'End Ride'}
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Waiting State */}
          {!newRide && !acceptedRide && !showLocationPrompt && (
            <div className="bg-white rounded-3xl shadow-lg p-12 text-center">
              <div className="text-7xl mb-6">🚗</div>
              <h3 className="text-2xl font-bold text-gray-800 mb-3">Ready for rides</h3>
              <p className="text-gray-600 mb-6">Waiting for ride requests...</p>
              <div className="space-y-2 text-sm">
                <div className={`flex items-center justify-center space-x-2 ${socket?.connected ? 'text-green-600' : 'text-red-600'}`}>
                  <div className={`w-2 h-2 rounded-full ${socket?.connected ? 'bg-green-600' : 'bg-red-600'} animate-pulse`}></div>
                  <span>Socket: {socket?.connected ? 'Connected' : 'Disconnected'}</span>
                </div>
                <div className={`flex items-center justify-center space-x-2 ${locationStatus.includes('✅') ? 'text-green-600' : 'text-orange-600'}`}>
                  <span>📍</span>
                  <span>{locationStatus}</span>
                </div>
              </div>
              <div className="mt-8">
                <div className="inline-flex space-x-2">
                  <div className="w-3 h-3 bg-green-600 rounded-full animate-bounce"></div>
                  <div className="w-3 h-3 bg-green-600 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
                  <div className="w-3 h-3 bg-green-600 rounded-full animate-bounce" style={{animationDelay: '0.4s'}}></div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CaptainHome;