// src/context/UserContext.jsx
import React, { createContext, useState, useContext, useEffect } from 'react';
import { initializeSocket, disconnectSocket } from '../config/socket';

// Export as UserDataContext (what your components expect)
export const UserDataContext = createContext();

// Export as UserProvider (what main.jsx expects)
export const UserProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        // Check for existing token on mount
        const token = localStorage.getItem('token');
        const storedUser = localStorage.getItem('user');
        
        if (token && storedUser) {
            const userData = JSON.parse(storedUser);
            setUser(userData);
            
            // Initialize socket connection
            initializeSocket(userData._id, 'user');
        }
        
        setIsLoading(false);
    }, []);

    const login = (userData, token) => {
        localStorage.setItem('token', token);
        localStorage.setItem('user', JSON.stringify(userData));
        setUser(userData);
        
        // Initialize socket
        initializeSocket(userData._id, 'user');
    };

    const logout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setUser(null);
        disconnectSocket();
    };

    return (
        <UserDataContext.Provider value={{ user, setUser, login, logout, isLoading }}>
            {children}
        </UserDataContext.Provider>
    );
};

// Also export as UserContext for backwards compatibility
export const UserContext = UserProvider;

// Hook to use the context
export const useUser = () => {
    const context = useContext(UserDataContext);
    if (!context) {
        throw new Error('useUser must be used within UserProvider');
    }
    return context;
};