// src/pages/CreateRide.jsx - Example with real-time updates
import React, { useState, useEffect } from 'react';
import { rideService, mapService } from '../services/apiServices';
import { getSocket } from '../config/socket';

const CreateRide = () => {
    const [pickup, setPickup] = useState('');
    const [destination, setDestination] = useState('');
    const [vehicleType, setVehicleType] = useState('car');
    const [fare, setFare] = useState(null);
    const [loading, setLoading] = useState(false);
    const [currentRide, setCurrentRide] = useState(null);
    const [suggestions, setSuggestions] = useState([]);

    // Setup socket listeners
    useEffect(() => {
        const socket = getSocket();
        
        if (socket) {
            // Listen for ride confirmed by captain
            socket.on('ride-confirmed', (ride) => {
                console.log('Ride confirmed!', ride);
                setCurrentRide(ride);
                alert(`Captain ${ride.captain.fullname.firstname} accepted your ride!`);
            });

            // Listen for ride started
            socket.on('ride-started', (ride) => {
                console.log('Ride started!', ride);
                setCurrentRide(ride);
                alert('Your ride has started!');
            });

            // Listen for ride ended
            socket.on('ride-ended', (ride) => {
                console.log('Ride ended!', ride);
                setCurrentRide(ride);
                alert('Ride completed! Thank you for riding with us.');
            });
        }

        return () => {
            if (socket) {
                socket.off('ride-confirmed');
                socket.off('ride-started');
                socket.off('ride-ended');
            }
        };
    }, []);

    const handleGetFare = async () => {
        if (!pickup || !destination) {
            alert('Please enter both pickup and destination');
            return;
        }

        setLoading(true);
        try {
            const fareData = await rideService.getFare(pickup, destination);
            setFare(fareData);
        } catch (error) {
            console.error('Error getting fare:', error);
            alert('Failed to get fare. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const handleCreateRide = async () => {
        setLoading(true);
        try {
            const ride = await rideService.createRide({
                pickup,
                destination,
                vehicleType
            });
            
            setCurrentRide(ride);
            alert('Ride created! Waiting for captain to accept...');
        } catch (error) {
            console.error('Error creating ride:', error);
            alert('Failed to create ride. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const handleSuggestions = async (input) => {
        if (input.length < 3) {
            setSuggestions([]);
            return;
        }

        try {
            const data = await mapService.getSuggestions(input);
            setSuggestions(data);
        } catch (error) {
            console.error('Error getting suggestions:', error);
        }
    };

    return (
        <div className="max-w-2xl mx-auto p-6">
            <h1 className="text-3xl font-bold mb-6">Book a Ride</h1>

            {/* Pickup Input */}
            <div className="mb-4">
                <label className="block text-gray-700 mb-2">Pickup Location</label>
                <input
                    type="text"
                    value={pickup}
                    onChange={(e) => {
                        setPickup(e.target.value);
                        handleSuggestions(e.target.value);
                    }}
                    className="w-full px-4 py-2 border rounded-lg"
                    placeholder="Enter pickup location"
                />
            </div>

            {/* Destination Input */}
            <div className="mb-4">
                <label className="block text-gray-700 mb-2">Destination</label>
                <input
                    type="text"
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                    className="w-full px-4 py-2 border rounded-lg"
                    placeholder="Enter destination"
                />
            </div>

            {/* Vehicle Type Selection */}
            <div className="mb-4">
                <label className="block text-gray-700 mb-2">Vehicle Type</label>
                <div className="flex gap-4">
                    {['car', 'auto', 'motorcycle'].map((type) => (
                        <button
                            key={type}
                            onClick={() => setVehicleType(type)}
                            className={`px-6 py-2 rounded-lg ${
                                vehicleType === type
                                    ? 'bg-blue-500 text-white'
                                    : 'bg-gray-200'
                            }`}
                        >
                            {type.charAt(0).toUpperCase() + type.slice(1)}
                        </button>
                    ))}
                </div>
            </div>

            {/* Get Fare Button */}
            <button
                onClick={handleGetFare}
                disabled={loading}
                className="w-full bg-green-500 text-white py-3 rounded-lg mb-4 hover:bg-green-600 disabled:bg-gray-300"
            >
                {loading ? 'Loading...' : 'Get Fare Estimate'}
            </button>

            {/* Display Fare */}
            {fare && (
                <div className="bg-gray-100 p-4 rounded-lg mb-4">
                    <h3 className="font-bold mb-2">Fare Estimates:</h3>
                    <p>Car: ₹{fare.car}</p>
                    <p>Auto: ₹{fare.auto}</p>
                    <p>Motorcycle: ₹{fare.motorcycle}</p>
                </div>
            )}

            {/* Create Ride Button */}
            <button
                onClick={handleCreateRide}
                disabled={loading || !fare}
                className="w-full bg-blue-500 text-white py-3 rounded-lg hover:bg-blue-600 disabled:bg-gray-300"
            >
                {loading ? 'Creating...' : 'Book Ride'}
            </button>

            {/* Current Ride Status */}
            {currentRide && (
                <div className="mt-6 bg-yellow-100 p-4 rounded-lg">
                    <h3 className="font-bold mb-2">Current Ride Status:</h3>
                    <p>Status: {currentRide.status}</p>
                    <p>Fare: ₹{currentRide.fare}</p>
                    {currentRide.otp && <p>OTP: {currentRide.otp}</p>}
                </div>
            )}
        </div>
    );
};

export default CreateRide;