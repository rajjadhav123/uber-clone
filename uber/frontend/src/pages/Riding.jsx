import React, { useEffect, useContext } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { SocketContext } from '../context/SocketContext';
import LiveTracking from '../components/LiveTracking';

const Riding = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const { socket } = useContext(SocketContext);
    const { ride } = location.state || {};

    useEffect(() => {
        if (!ride) {
            // If no ride data, redirect to home
            navigate('/home');
            return;
        }

        // Listen for ride ended event
        if (socket) {
            socket.on('ride-ended', (data) => {
                console.log('🏁 Ride ended:', data);
                alert(`✅ Ride Completed!\n\nFare: ₹${data.fare}\n\nThank you for riding with us!`);
                
                // Redirect to home after 2 seconds
                setTimeout(() => {
                    navigate('/home');
                }, 2000);
            });

            return () => {
                socket.off('ride-ended');
            };
        }
    }, [ride, socket, navigate]);

    if (!ride) {
        return (
            <div className="h-screen flex items-center justify-center">
                <div className="text-center">
                    <p className="text-xl text-gray-600 mb-4">No active ride</p>
                    <Link to="/home" className="px-6 py-3 bg-blue-500 text-white rounded-lg">
                        Go to Home
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <div className='h-screen relative flex flex-col'>
            {/* Header */}
            <div className='absolute top-0 left-0 right-0 z-10 p-4 bg-gradient-to-b from-black/50 to-transparent'>
                <div className='flex items-center justify-between'>
                    <div className='bg-white rounded-lg px-4 py-2 shadow-lg'>
                        <p className='text-sm font-semibold text-gray-800'>
                            Ride Status: <span className='text-green-600'>
                                {ride.status === 'ongoing' ? '🚗 In Progress' : '✅ Active'}
                            </span>
                        </p>
                    </div>
                    <Link 
                        to='/home' 
                        className='h-12 w-12 bg-white flex items-center justify-center rounded-full shadow-lg hover:bg-gray-100'
                    >
                        <i className="text-xl font-medium ri-home-5-line"></i>
                    </Link>
                </div>
            </div>

            {/* Map Container */}
            <div className='h-1/2 w-full relative'>
                <LiveTracking />
            </div>

            {/* Ride Details */}
            <div className='h-1/2 bg-white rounded-t-3xl shadow-2xl p-6 overflow-y-auto'>
                {/* Captain Info */}
                <div className='flex items-center justify-between mb-6 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl'>
                    <div className='flex items-center space-x-4'>
                        <div className='h-16 w-16 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center text-white text-2xl font-bold shadow-lg'>
                            {ride.captain?.fullname?.firstname?.charAt(0) || 'C'}
                        </div>
                        <div>
                            <h2 className='text-xl font-bold text-gray-800 capitalize'>
                                {ride.captain?.fullname?.firstname} {ride.captain?.fullname?.lastname}
                            </h2>
                            <div className='flex items-center space-x-2 text-sm text-gray-600 mt-1'>
                                <span className='font-semibold'>{ride.captain?.vehicle?.plate}</span>
                                <span>•</span>
                                <span className='capitalize'>{ride.captain?.vehicle?.color} {ride.captain?.vehicle?.vehicleType}</span>
                            </div>
                            <div className='flex items-center space-x-1 mt-1'>
                                <i className="ri-star-fill text-yellow-400 text-sm"></i>
                                <span className='text-sm font-semibold text-gray-700'>4.8</span>
                            </div>
                        </div>
                    </div>
                    <div className='text-center'>
                        <a 
                            href={`tel:${ride.captain?.phone || ''}`}
                            className='h-12 w-12 bg-green-500 hover:bg-green-600 rounded-full flex items-center justify-center shadow-lg'
                        >
                            <i className="ri-phone-fill text-white text-xl"></i>
                        </a>
                        <p className='text-xs text-gray-500 mt-1'>Call</p>
                    </div>
                </div>

                {/* Trip Details */}
                <div className='space-y-4'>
                    {/* Pickup Location */}
                    <div className='flex items-start gap-4 p-4 bg-green-50 rounded-xl border-2 border-green-100'>
                        <div className='mt-1'>
                            <i className="ri-map-pin-line text-2xl text-green-600"></i>
                        </div>
                        <div className='flex-1'>
                            <p className='text-xs font-semibold text-green-600 uppercase tracking-wide mb-1'>
                                Pickup Location
                            </p>
                            <h3 className='text-base font-semibold text-gray-800'>
                                {ride.pickup}
                            </h3>
                        </div>
                    </div>

                    {/* Destination */}
                    <div className='flex items-start gap-4 p-4 bg-purple-50 rounded-xl border-2 border-purple-100'>
                        <div className='mt-1'>
                            <i className="ri-map-pin-fill text-2xl text-purple-600"></i>
                        </div>
                        <div className='flex-1'>
                            <p className='text-xs font-semibold text-purple-600 uppercase tracking-wide mb-1'>
                                Destination
                            </p>
                            <h3 className='text-base font-semibold text-gray-800'>
                                {ride.destination}
                            </h3>
                        </div>
                    </div>

                    {/* Fare */}
                    <div className='flex items-center gap-4 p-4 bg-yellow-50 rounded-xl border-2 border-yellow-100'>
                        <div>
                            <i className="ri-money-rupee-circle-fill text-3xl text-yellow-600"></i>
                        </div>
                        <div className='flex-1'>
                            <p className='text-xs font-semibold text-yellow-600 uppercase tracking-wide mb-1'>
                                Total Fare
                            </p>
                            <h3 className='text-2xl font-bold text-gray-800'>
                                ₹{ride.fare}
                            </h3>
                            <p className='text-xs text-gray-500 mt-1'>Cash Payment</p>
                        </div>
                    </div>

                    {/* OTP Display (if ride not started yet) */}
                    {ride.status === 'accepted' && ride.otp && (
                        <div className='p-4 bg-orange-50 rounded-xl border-2 border-orange-300'>
                            <p className='text-xs font-semibold text-orange-600 uppercase tracking-wide mb-2 text-center'>
                                🔐 Your OTP
                            </p>
                            <p className='text-3xl font-bold text-orange-600 tracking-widest text-center'>
                                {ride.otp}
                            </p>
                            <p className='text-xs text-gray-600 text-center mt-2'>
                                Share this OTP with your captain to start the ride
                            </p>
                        </div>
                    )}
                </div>

                {/* Action Buttons */}
                <div className='mt-6 space-y-3'>
                    {ride.status === 'ongoing' && (
                        <div className='p-4 bg-blue-50 rounded-xl border-2 border-blue-200 text-center'>
                            <p className='text-sm font-semibold text-blue-800 mb-1'>
                                🚗 Ride in progress
                            </p>
                            <p className='text-xs text-gray-600'>
                                Sit back and enjoy your journey!
                            </p>
                        </div>
                    )}

                    <button 
                        onClick={() => navigate('/home')}
                        className='w-full py-3 bg-gradient-to-r from-red-500 to-pink-500 text-white font-semibold rounded-xl hover:from-red-600 hover:to-pink-600 transition shadow-lg'
                    >
                        🏠 Back to Home
                    </button>
                </div>

                {/* Safety Info */}
                <div className='mt-4 p-3 bg-gray-50 rounded-lg'>
                    <div className='flex items-center justify-center space-x-4 text-xs text-gray-600'>
                        <button className='flex items-center space-x-1 hover:text-blue-600'>
                            <i className="ri-shield-check-line"></i>
                            <span>Share Trip</span>
                        </button>
                        <span>•</span>
                        <button className='flex items-center space-x-1 hover:text-red-600'>
                            <i className="ri-alarm-warning-line"></i>
                            <span>Emergency</span>
                        </button>
                        <span>•</span>
                        <button className='flex items-center space-x-1 hover:text-green-600'>
                            <i className="ri-customer-service-line"></i>
                            <span>Support</span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Riding;