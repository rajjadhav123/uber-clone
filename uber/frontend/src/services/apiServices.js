// src/services/apiServices.js
import api from '../config/api';

// ========== USER ENDPOINTS ==========
export const userService = {
    register: async (userData) => {
        const response = await api.post('/users/register', userData);
        return response.data;
    },

    login: async (credentials) => {
        const response = await api.post('/users/login', credentials);
        return response.data;
    },

    getProfile: async () => {
        const response = await api.get('/users/profile');
        return response.data;
    },

    logout: async () => {
        const response = await api.get('/users/logout');
        return response.data;
    }
};

// ========== CAPTAIN ENDPOINTS ==========
export const captainService = {
    register: async (captainData) => {
        const response = await api.post('/captains/register', captainData);
        return response.data;
    },

    login: async (credentials) => {
        const response = await api.post('/captains/login', credentials);
        return response.data;
    },

    getProfile: async () => {
        const response = await api.get('/captains/profile');
        return response.data;
    },

    logout: async () => {
        const response = await api.get('/captains/logout');
        return response.data;
    },

    updateLocation: async (location) => {
        const response = await api.post('/captains/update-location', { location });
        return response.data;
    }
};

// ========== RIDE ENDPOINTS ==========
export const rideService = {
    getFare: async (pickup, destination) => {
        const response = await api.get('/rides/get-fare', {
            params: { pickup, destination }
        });
        return response.data;
    },

    createRide: async (rideData) => {
        const response = await api.post('/rides/create', rideData);
        return response.data;
    },

    confirmRide: async (rideId) => {
        const response = await api.post('/rides/confirm', { rideId });
        return response.data;
    },

    startRide: async (rideId, otp) => {
        const response = await api.get('/rides/start-ride', {
            params: { rideId, otp }
        });
        return response.data;
    },

    endRide: async (rideId) => {
        const response = await api.post('/rides/end-ride', { rideId });
        return response.data;
    },

    cancelRide: async (rideId) => {
        const response = await api.post('/rides/cancel', { rideId });
        return response.data;
    },

    getRideHistory: async () => {
        const response = await api.get('/rides/history');
        return response.data;
    },

    getCaptainRideHistory: async () => {
        const response = await api.get('/rides/captain-history');
        return response.data;
    }
};

// ========== MAPS ENDPOINTS ==========
export const mapService = {
    getCoordinates: async (address) => {
        const response = await api.get('/maps/get-coordinates', {
            params: { address }
        });
        return response.data;
    },

    getDistanceTime: async (origin, destination) => {
        const response = await api.get('/maps/get-distance-time', {
            params: { origin, destination }
        });
        return response.data;
    },

    getSuggestions: async (input) => {
        const response = await api.get('/maps/get-suggestions', {
            params: { input }
        });
        return response.data;
    }
};