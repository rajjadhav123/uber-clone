// src/context/CapatainContext.jsx
import React, { createContext, useState, useContext, useEffect } from 'react';
import { initializeSocket, disconnectSocket } from '../config/socket';

// Export as CaptainDataContext (what your components expect)
export const CaptainDataContext = createContext();

export const CaptainContext = ({ children }) => {
    const [captain, setCaptain] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        // Check for existing token on mount
        const token = localStorage.getItem('token');
        const storedCaptain = localStorage.getItem('captain');
        
        if (token && storedCaptain) {
            const captainData = JSON.parse(storedCaptain);
            setCaptain(captainData);
            
            // Initialize socket connection
            initializeSocket(captainData._id, 'captain');
        }
        
        setIsLoading(false);
    }, []);

    const login = (captainData, token) => {
        localStorage.setItem('token', token);
        localStorage.setItem('captain', JSON.stringify(captainData));
        setCaptain(captainData);
        
        // Initialize socket
        initializeSocket(captainData._id, 'captain');
    };

    const logout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('captain');
        setCaptain(null);
        disconnectSocket();
    };

    return (
        <CaptainDataContext.Provider value={{ captain, setCaptain, login, logout, isLoading }}>
            {children}
        </CaptainDataContext.Provider>
    );
};

// Optional: Keep this hook for convenience
export const useCaptain = () => {
    const context = useContext(CaptainDataContext);
    if (!context) {
        throw new Error('useCaptain must be used within CaptainContext');
    }
    return context;
};
export const CaptainProvider = CaptainContext;