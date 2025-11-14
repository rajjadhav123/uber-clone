const axios = require('axios');
const captainModel = require('../models/captain.model');

module.exports.getAddressCoordinate = async (address) => {
    const apiKey = process.env.GOOGLE_MAPS_API;
    const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(address)}&key=${apiKey}`;

    try {
        const response = await axios.get(url);
        console.log('Geocode API Status:', response.data.status);
        
        if (response.data.status === 'OK') {
            const location = response.data.results[0].geometry.location;
            return {
                lat: location.lat,
                lng: location.lng
            };
        } else {
            console.error('Geocode API Error:', response.data);
            throw new Error(`Unable to fetch coordinates: ${response.data.status}`);
        }
    } catch (error) {
        console.error('Error fetching coordinates:', error.message);
        throw error;
    }
};

module.exports.getDistanceTime = async (origin, destination) => {
    if (!origin || !destination) {
        throw new Error('Origin and destination are required');
    }

    const apiKey = process.env.GOOGLE_MAPS_API;
    const url = `https://maps.googleapis.com/maps/api/distancematrix/json?origins=${encodeURIComponent(origin)}&destinations=${encodeURIComponent(destination)}&key=${apiKey}`;

    try {
        console.log('Fetching distance for:', { origin, destination });
        const response = await axios.get(url);
        
        console.log('Distance Matrix API Status:', response.data.status);

        if (response.data.status === 'OK') {
            const element = response.data.rows[0].elements[0];
            
            console.log('Element status:', element.status);
            
            if (element.status === 'ZERO_RESULTS') {
                throw new Error('No routes found between these locations');
            }
            
            if (element.status === 'NOT_FOUND') {
                throw new Error('One or both locations could not be found');
            }
            
            if (element.status !== 'OK') {
                throw new Error(`Route calculation failed: ${element.status}`);
            }

            return element;
        } else {
            throw new Error(`Distance Matrix API error: ${response.data.status} - ${response.data.error_message || 'Unknown error'}`);
        }
    } catch (error) {
        if (error.response) {
            console.error('API Response Error:', error.response.data);
            throw new Error(`Maps API Error: ${error.response.data.error_message || error.message}`);
        }
        console.error('Error fetching distance:', error.message);
        throw error;
    }
};

module.exports.getAutoCompleteSuggestions = async (input) => {
    if (!input) {
        throw new Error('Query is required');
    }

    const apiKey = process.env.GOOGLE_MAPS_API;
    const url = `https://maps.googleapis.com/maps/api/place/autocomplete/json?input=${encodeURIComponent(input)}&key=${apiKey}&components=country:in`;

    try {
        const response = await axios.get(url);
        console.log('Autocomplete API Status:', response.data.status);
        
        if (response.data.status === 'OK') {
            return response.data.predictions.map(prediction => prediction.description).filter(value => value);
        } else if (response.data.status === 'ZERO_RESULTS') {
            return [];
        } else {
            console.error('Autocomplete API Error:', response.data);
            throw new Error(`Unable to fetch suggestions: ${response.data.status}`);
        }
    } catch (error) {
        console.error('Error fetching suggestions:', error.message);
        throw error;
    }
};

// FIXED: Updated for GeoJSON format
module.exports.getCaptainsInTheRadius = async (lat, lng, radius=100) => {
    console.log(`🔍 Searching for captains near [${lng}, ${lat}] within ${radius}km`);
    
    // Radius in kilometers - convert to radians for MongoDB
    // Earth radius = 6371 km
    const radiusInRadians = radius / 6371;

    try {
        const captains = await captainModel.find({
            location: {
                $geoWithin: {
                    // GeoJSON format: [longitude, latitude]
                    $centerSphere: [[lng, lat], radiusInRadians]
                }
            }
        });

        console.log(`✅ Found ${captains.length} captains in radius`);
        
        // If no captains found, let's check if ANY captains exist with valid locations
        if (captains.length === 0) {
            const allCaptains = await captainModel.find({
                'location.coordinates': { $exists: true, $ne: [0, 0] }
            }).select('fullname location');
            
            console.log(`ℹ️ Total captains with valid locations: ${allCaptains.length}`);
            if (allCaptains.length > 0) {
                console.log('Sample captain locations:', allCaptains.map(c => ({
                    name: c.fullname.firstname,
                    coords: c.location.coordinates
                })));
            }
        }

        return captains;
    } catch (error) {
        console.error('❌ Error finding captains:', error);
        throw error;
    }
};