import React, { useContext, useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserDataContext } from '../context/UserContext';
import { SocketContext } from '../context/SocketContext';

const Home = () => {
  const navigate = useNavigate();
  const { user } = useContext(UserDataContext);
  const { socket } = useContext(SocketContext);
  
  const [pickup, setPickup] = useState('');
  const [destination, setDestination] = useState('');
  const [vehicleType, setVehicleType] = useState('car');
  const [fareData, setFareData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [pickupSuggestions, setPickupSuggestions] = useState([]);
  const [destSuggestions, setDestSuggestions] = useState([]);
  const [showPickupPanel, setShowPickupPanel] = useState(false);
  const [showDestPanel, setShowDestPanel] = useState(false);
  
  const [currentRide, setCurrentRide] = useState(null);
  const [rideStatus, setRideStatus] = useState(null);
  const [captainLocation, setCaptainLocation] = useState(null);

  // Google Maps
  const mapRef = useRef(null);
  const googleMapRef = useRef(null);
  const pickupMarkerRef = useRef(null);
  const destMarkerRef = useRef(null);
  const captainMarkerRef = useRef(null);
  const directionsRendererRef = useRef(null);
  const userMarkerRef = useRef(null);

  const pickupDebounce = useRef(null);
  const destDebounce = useRef(null);

  // Initialize Google Maps - FIXED LINE HERE!
  useEffect(() => {
    if (!window.google) {
      const script = document.createElement('script');
      script.src = `https://maps.googleapis.com/maps/api/js?key=${import.meta.env.VITE_GOOGLE_MAPS_API_KEY}&libraries=places`;
      script.async = true;
      script.defer = true;
      script.onload = initMap;
      document.head.appendChild(script);
    } else {
      initMap();
    }
  }, []);
  const initMap = () => {
    if (!mapRef.current || !window.google) return;

    const defaultCenter = { lat: 19.076, lng: 72.8777 };

    googleMapRef.current = new window.google.maps.Map(mapRef.current, {
      center: defaultCenter,
      zoom: 13,
      zoomControl: true,
      mapTypeControl: false,
      streetViewControl: false,
      fullscreenControl: false,
      styles: [
        {
          featureType: "poi",
          elementType: "labels",
          stylers: [{ visibility: "off" }]
        }
      ]
    });

    directionsRendererRef.current = new window.google.maps.DirectionsRenderer({
      map: googleMapRef.current,
      suppressMarkers: true,
      polylineOptions: {
        strokeColor: '#000000',
        strokeWeight: 4,
      }
    });

    // Get user's current location
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const userLocation = {
            lat: position.coords.latitude,
            lng: position.coords.longitude
          };
          googleMapRef.current.setCenter(userLocation);
          
          userMarkerRef.current = new window.google.maps.Marker({
            position: userLocation,
            map: googleMapRef.current,
            icon: {
              path: window.google.maps.SymbolPath.CIRCLE,
              scale: 10,
              fillColor: '#4285F4',
              fillOpacity: 1,
              strokeColor: '#ffffff',
              strokeWeight: 3,
            },
            title: 'Your Location'
          });
        },
        (error) => {
          console.log('Location access denied:', error);
        }
      );
    }
  };

  // Update map when pickup/destination change
  useEffect(() => {
    if (!googleMapRef.current || !window.google) return;

    const updateMap = async () => {
      if (pickupMarkerRef.current) pickupMarkerRef.current.setMap(null);
      if (destMarkerRef.current) destMarkerRef.current.setMap(null);

      if (pickup && destination) {
        const directionsService = new window.google.maps.DirectionsService();
        
        directionsService.route(
          {
            origin: pickup,
            destination: destination,
            travelMode: window.google.maps.TravelMode.DRIVING,
          },
          (result, status) => {
            if (status === 'OK') {
              directionsRendererRef.current.setDirections(result);
              
              // Add custom markers
              const route = result.routes[0];
              const startLocation = route.legs[0].start_location;
              const endLocation = route.legs[0].end_location;

              pickupMarkerRef.current = new window.google.maps.Marker({
                position: startLocation,
                map: googleMapRef.current,
                label: {
                  text: 'A',
                  color: 'white',
                  fontSize: '14px',
                  fontWeight: 'bold'
                },
                icon: {
                  path: window.google.maps.SymbolPath.CIRCLE,
                  scale: 20,
                  fillColor: '#34D399',
                  fillOpacity: 1,
                  strokeColor: '#ffffff',
                  strokeWeight: 3,
                },
                title: 'Pickup'
              });

              destMarkerRef.current = new window.google.maps.Marker({
                position: endLocation,
                map: googleMapRef.current,
                label: {
                  text: 'B',
                  color: 'white',
                  fontSize: '14px',
                  fontWeight: 'bold'
                },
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
      } else if (pickup) {
        const geocoder = new window.google.maps.Geocoder();
        geocoder.geocode({ address: pickup }, (results, status) => {
          if (status === 'OK' && results[0]) {
            const location = results[0].geometry.location;
            
            pickupMarkerRef.current = new window.google.maps.Marker({
              position: location,
              map: googleMapRef.current,
              icon: {
                url: 'http://maps.google.com/mapfiles/ms/icons/green-dot.png'
              },
              title: 'Pickup Location'
            });
            
            googleMapRef.current.setCenter(location);
            googleMapRef.current.setZoom(14);
          }
        });
      }
    };

    updateMap();
  }, [pickup, destination]);

  // Update captain location on map
  useEffect(() => {
    if (!googleMapRef.current || !window.google || !captainLocation) return;

    if (captainMarkerRef.current) {
      captainMarkerRef.current.setPosition(captainLocation);
    } else {
      captainMarkerRef.current = new window.google.maps.Marker({
        position: captainLocation,
        map: googleMapRef.current,
        icon: {
          url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(`
            <svg width="40" height="40" viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg">
              <circle cx="20" cy="20" r="18" fill="#000000" stroke="#ffffff" stroke-width="2"/>
              <path d="M20 10 L30 25 L20 22 L10 25 Z" fill="#ffffff"/>
            </svg>
          `),
          scaledSize: new window.google.maps.Size(40, 40),
          anchor: new window.google.maps.Point(20, 20)
        },
        title: 'Captain Location'
      });
    }

    // Center map to show both captain and pickup
    if (pickupMarkerRef.current) {
      const bounds = new window.google.maps.LatLngBounds();
      bounds.extend(captainLocation);
      bounds.extend(pickupMarkerRef.current.getPosition());
      googleMapRef.current.fitBounds(bounds);
    }
  }, [captainLocation]);

  // Socket listeners
  useEffect(() => {
    if (socket && user) {
      console.log('👂 Setting up socket listeners for user:', user._id);

      socket.on('ride-confirmed', (data) => {
        console.log('✅ Ride confirmed by captain:', data);
        setCurrentRide(data);
        setRideStatus('accepted');
        
        // Set initial captain location if available
        if (data.captain?.location?.ltd && data.captain?.location?.lng) {
          setCaptainLocation({
            lat: data.captain.location.ltd,
            lng: data.captain.location.lng
          });
        }
      });

      socket.on('captain-location-update', (data) => {
        console.log('📍 Captain location update:', data);
        if (data.location) {
          setCaptainLocation({
            lat: data.location.ltd || data.location.lat,
            lng: data.location.lng
          });
        }
      });

      socket.on('ride-started', (data) => {
        console.log('🚀 Ride started:', data);
        setCurrentRide(data);
        setRideStatus('ongoing');
        navigate('/riding', { state: { ride: data } });
      });

      socket.on('ride-ended', (data) => {
        console.log('🏁 Ride ended:', data);
        setCurrentRide(data);
        setRideStatus('completed');
        alert(`✅ Ride completed!\n\nFare: ₹${data.fare}\n\nThank you for riding with us!`);
        setTimeout(() => {
          setCurrentRide(null);
          setRideStatus(null);
          setCaptainLocation(null);
          setPickup('');
          setDestination('');
          setFareData(null);
          if (captainMarkerRef.current) {
            captainMarkerRef.current.setMap(null);
            captainMarkerRef.current = null;
          }
        }, 2000);
      });

      socket.on('ride-cancelled', (data) => {
        console.log('❌ Ride cancelled:', data);
        alert('Ride was cancelled.');
        setCurrentRide(null);
        setRideStatus(null);
        setCaptainLocation(null);
        if (captainMarkerRef.current) {
          captainMarkerRef.current.setMap(null);
          captainMarkerRef.current = null;
        }
      });

      return () => {
        socket.off('ride-confirmed');
        socket.off('captain-location-update');
        socket.off('ride-started');
        socket.off('ride-ended');
        socket.off('ride-cancelled');
      };
    }
  }, [socket, user, navigate]);

  const handlePickupChange = (e) => {
    const value = e.target.value;
    setPickup(value);
    setError('');

    if (pickupDebounce.current) clearTimeout(pickupDebounce.current);

    if (value.length > 2) {
      pickupDebounce.current = setTimeout(async () => {
        try {
          const token = localStorage.getItem('token');
          const response = await fetch(
            `${import.meta.env.VITE_BASE_URL}/maps/get-suggestions?input=${encodeURIComponent(value)}`,
            { headers: { 'Authorization': `Bearer ${token}` } }
          );
          const data = await response.json();
          if (response.ok && Array.isArray(data)) {
            setPickupSuggestions(data);
            setShowPickupPanel(true);
          }
        } catch (error) {
          console.error('Error fetching pickup suggestions:', error);
        }
      }, 300);
    } else {
      setPickupSuggestions([]);
      setShowPickupPanel(false);
    }
  };

  const handleDestinationChange = (e) => {
    const value = e.target.value;
    setDestination(value);
    setError('');

    if (destDebounce.current) clearTimeout(destDebounce.current);

    if (value.length > 2) {
      destDebounce.current = setTimeout(async () => {
        try {
          const token = localStorage.getItem('token');
          const response = await fetch(
            `${import.meta.env.VITE_BASE_URL}/maps/get-suggestions?input=${encodeURIComponent(value)}`,
            { headers: { 'Authorization': `Bearer ${token}` } }
          );
          const data = await response.json();
          if (response.ok && Array.isArray(data)) {
            setDestSuggestions(data);
            setShowDestPanel(true);
          }
        } catch (error) {
          console.error('Error fetching destination suggestions:', error);
        }
      }, 300);
    } else {
      setDestSuggestions([]);
      setShowDestPanel(false);
    }
  };

  const handleGetFare = async () => {
    if (!pickup || !destination) {
      setError('Please enter both pickup and destination');
      return;
    }

    setLoading(true);
    setError('');
    setFareData(null);

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(
        `${import.meta.env.VITE_BASE_URL}/rides/get-fare?pickup=${encodeURIComponent(pickup)}&destination=${encodeURIComponent(destination)}`,
        { headers: { 'Authorization': `Bearer ${token}` } }
      );

      const data = await response.json();
      
      if (response.ok) {
        setFareData(data);
      } else {
        setError(data.message || 'Failed to get fare');
      }
    } catch (error) {
      console.error('Error getting fare:', error);
      setError('Network error. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateRide = async () => {
    if (!pickup || !destination || !vehicleType) {
      setError('Please fill all fields');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(
        `${import.meta.env.VITE_BASE_URL}/rides/create`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ pickup, destination, vehicleType })
        }
      );

      const data = await response.json();
      
      if (response.ok) {
        console.log('✅ Ride created:', data);
        setCurrentRide(data);
        setRideStatus('pending');
        setFareData(null); // Hide fare panel when ride is created
        localStorage.setItem('currentRide', JSON.stringify(data));
      } else {
        setError(data.message || 'Failed to create ride');
        alert(`Failed to create ride: ${data.message || 'Unknown error'}`);
      }
    } catch (error) {
      console.error('Error creating ride:', error);
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelRide = async () => {
    if (!currentRide) return;

    try {
      const token = localStorage.getItem('token');
      await fetch(`${import.meta.env.VITE_BASE_URL}/rides/cancel/${currentRide._id}`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
    } catch (error) {
      console.error('Error cancelling ride:', error);
    }

    setCurrentRide(null);
    setRideStatus(null);
    setCaptainLocation(null);
    setPickup('');
    setDestination('');
    setFareData(null);
    localStorage.removeItem('currentRide');
    
    if (captainMarkerRef.current) {
      captainMarkerRef.current.setMap(null);
      captainMarkerRef.current = null;
    }
  };

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-gray-50">
      {/* Google Map */}
      <div className="h-3/5 w-full relative">
        <div ref={mapRef} className="w-full h-full"></div>
        
        {/* Header Overlay on Map */}
        <div className="absolute top-0 left-0 right-0 bg-gradient-to-b from-black/70 via-black/40 to-transparent p-5 pb-8">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-white drop-shadow-2xl">Uber</h1>
              {user && (
                <p className="text-sm text-white/90 mt-1">
                  Hi, {user.fullname?.firstname}
                </p>
              )}
            </div>
            <button
              onClick={() => navigate('/user/logout')}
              className="px-4 py-2 bg-white text-black rounded-full hover:bg-gray-100 transition shadow-lg font-medium"
            >
              Logout
            </button>
          </div>
        </div>

        {/* Captain tracking indicator */}
        {rideStatus === 'accepted' && captainLocation && (
          <div className="absolute bottom-4 left-4 right-4 bg-white rounded-2xl p-4 shadow-2xl">
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 bg-black rounded-full flex items-center justify-center">
                <span className="text-2xl">🚗</span>
              </div>
              <div className="flex-1">
                <p className="font-bold text-gray-900">Captain is on the way</p>
                <p className="text-sm text-gray-600">Track your ride in real-time</p>
              </div>
              <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Panel */}
      <div className="h-2/5 bg-white overflow-y-auto rounded-t-3xl shadow-2xl -mt-6 relative z-10">
        {currentRide ? (
          // Ride Status Panel
          <div className="p-5">
            <div className="bg-gradient-to-br from-gray-900 to-gray-700 text-white rounded-3xl p-6 shadow-2xl">
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-2xl font-bold">Your Ride</h2>
                <span className={`px-4 py-2 rounded-full text-sm font-bold ${
                  rideStatus === 'pending' ? 'bg-yellow-400 text-yellow-900' :
                  rideStatus === 'accepted' ? 'bg-green-400 text-green-900' :
                  'bg-blue-400 text-blue-900'
                }`}>
                  {rideStatus === 'pending' && '⏳ Finding driver...'}
                  {rideStatus === 'accepted' && '✅ Driver found'}
                  {rideStatus === 'ongoing' && '🚗 In progress'}
                </span>
              </div>

              {currentRide.captain && (
                <div className="bg-white rounded-2xl p-5 mb-4">
                  <div className="flex items-center space-x-4">
                    <div className="w-16 h-16 bg-gray-900 rounded-full flex items-center justify-center text-3xl">
                      👤
                    </div>
                    <div className="flex-1">
                      <p className="font-bold text-gray-900 text-lg">
                        {currentRide.captain.fullname?.firstname} {currentRide.captain.fullname?.lastname}
                      </p>
                      <p className="text-gray-600">
                        {currentRide.captain.vehicle?.vehicleType?.toUpperCase()} • {currentRide.captain.vehicle?.color}
                      </p>
                      <p className="text-gray-900 font-mono font-bold mt-1">
                        {currentRide.captain.vehicle?.plate}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {currentRide.otp && (
                <div className="bg-yellow-400 rounded-2xl p-5 text-center mb-4">
                  <p className="text-sm text-yellow-900 font-semibold mb-2">YOUR OTP</p>
                  <p className="font-bold text-5xl text-yellow-900 tracking-widest font-mono">
                    {currentRide.otp}
                  </p>
                  <p className="text-xs text-yellow-800 mt-2">Share with driver to start ride</p>
                </div>
              )}

              <div className="space-y-3">
                <div className="bg-white/10 backdrop-blur rounded-xl p-4">
                  <div className="flex items-start space-x-3">
                    <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                      <span className="text-white font-bold text-sm">A</span>
                    </div>
                    <div className="flex-1">
                      <p className="text-xs text-white/70 mb-1">Pickup</p>
                      <p className="font-semibold text-white">{currentRide.pickup}</p>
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
                      <p className="font-semibold text-white">{currentRide.destination}</p>
                    </div>
                  </div>
                </div>

                <div className="bg-white/10 backdrop-blur rounded-xl p-4 text-center">
                  <p className="text-xs text-white/70 mb-2">Fare</p>
                  <p className="font-bold text-4xl text-white">₹{currentRide.fare}</p>
                </div>

                {rideStatus === 'pending' && (
                  <button
                    onClick={handleCancelRide}
                    className="w-full py-4 bg-red-500 text-white font-bold rounded-xl hover:bg-red-600 transition mt-4"
                  >
                    Cancel Ride
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : (
          // Booking Form
          <div className="p-5 space-y-4">
            <div className="flex items-center space-x-2 mb-4">
              <div className="w-1 h-16 bg-gray-300 rounded-full"></div>
              <div className="flex-1 space-y-3">
                {/* Pickup */}
                <div className="relative">
                  <input
                    type="text"
                    value={pickup}
                    onChange={handlePickupChange}
                    onFocus={() => pickup.length > 2 && setShowPickupPanel(true)}
                    placeholder="Pickup location"
                    className="w-full p-4 bg-gray-100 rounded-xl focus:bg-white focus:ring-2 focus:ring-gray-900 focus:outline-none transition text-gray-900 placeholder-gray-500"
                  />
                  
                  {showPickupPanel && pickupSuggestions.length > 0 && (
                    <div className="absolute z-20 w-full mt-2 bg-white border border-gray-200 rounded-2xl shadow-2xl max-h-60 overflow-y-auto">
                      {pickupSuggestions.map((suggestion, index) => (
                        <div
                          key={index}
                          onClick={() => {
                            setPickup(suggestion);
                            setShowPickupPanel(false);
                            setPickupSuggestions([]);
                          }}
                          className="p-4 hover:bg-gray-50 cursor-pointer border-b border-gray-100 last:border-b-0 transition"
                        >
                          <p className="text-sm text-gray-900">{suggestion}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Destination */}
                <div className="relative">
                  <input
                    type="text"
                    value={destination}
                    onChange={handleDestinationChange}
                    onFocus={() => destination.length > 2 && setShowDestPanel(true)}
                    placeholder="Destination"
                    className="w-full p-4 bg-gray-100 rounded-xl focus:bg-white focus:ring-2 focus:ring-gray-900 focus:outline-none transition text-gray-900 placeholder-gray-500"
                  />
                  
                  {showDestPanel && destSuggestions.length > 0 && (
                    <div className="absolute z-20 w-full mt-2 bg-white border border-gray-200 rounded-2xl shadow-2xl max-h-60 overflow-y-auto">
                      {destSuggestions.map((suggestion, index) => (
                        <div
                          key={index}
                          onClick={() => {
                            setDestination(suggestion);
                            setShowDestPanel(false);
                            setDestSuggestions([]);
                          }}
                          className="p-4 hover:bg-gray-50 cursor-pointer border-b border-gray-100 last:border-b-0 transition"
                        >
                          <p className="text-sm text-gray-900">{suggestion}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {error && (
              <div className="p-4 bg-red-50 border-l-4 border-red-500 text-red-700 rounded-xl">
                <p className="text-sm font-medium">{error}</p>
              </div>
            )}

            {!fareData ? (
              <button
                onClick={handleGetFare}
                disabled={loading || !pickup || !destination}
                className="w-full py-4 bg-gray-900 text-white font-bold rounded-xl hover:bg-gray-800 disabled:bg-gray-300 disabled:cursor-not-allowed transition shadow-lg"
              >
                {loading ? 'Calculating...' : 'See Prices'}
              </button>
            ) : (
              <div className="space-y-3">
                <h3 className="font-bold text-gray-900 text-lg mb-3">Choose a ride</h3>
                
                {['car', 'auto', 'moto'].map((type) => (
                  <div
                    key={type}
                    onClick={() => setVehicleType(type)}
                    className={`p-4 rounded-2xl border-2 cursor-pointer transition ${
                      vehicleType === type
                        ? 'border-gray-900 bg-gray-50'
                        : 'border-gray-200 hover:border-gray-400'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        <div className="text-4xl">
                          {type === 'car' && '🚗'}
                          {type === 'auto' && '🛺'}
                          {type === 'moto' && '🏍️'}
                        </div>
                        <div>
                          <p className="font-bold text-gray-900 capitalize">{type}</p>
                          <p className="text-sm text-gray-600">
                            {type === 'car' && '2 mins away • Comfortable'}
                            {type === 'auto' && '3 mins away • Affordable'}
                            {type === 'moto' && '1 min away • Fast'}
                          </p>
                        </div>
                      </div>
                      <p className="font-bold text-xl text-gray-900">₹{fareData[type]}</p>
                    </div>
                  </div>
                ))}

                <button
                  onClick={handleCreateRide}
                  disabled={loading}
                  className="w-full py-4 bg-gray-900 text-white font-bold rounded-xl hover:bg-gray-800 disabled:bg-gray-300 transition shadow-lg mt-4"
                >
                  {loading ? 'Booking...' : 'Confirm Ride'}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Home;