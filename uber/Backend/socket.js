const socketIo = require('socket.io');
const userModel = require('./models/user.model');
const captainModel = require('./models/captain.model');

let io;

function initializeSocket(server) {
    io = socketIo(server, {
        cors: {
            origin: '*',
            methods: ['GET', 'POST']
        },
        pingTimeout: 60000,
        pingInterval: 25000
    });

    io.on('connection', (socket) => {
        console.log(`✅ Client connected: ${socket.id}`);

        socket.on('join', async (data) => {
            const { userId, userType } = data;

            if (!userId || !userType) {
                console.error('❌ Invalid join data:', data);
                return;
            }

            console.log(`👤 User joining: ${userId}, Type: ${userType}, Socket: ${socket.id}`);

            try {
                if (userType === 'user') {
                    const user = await userModel.findByIdAndUpdate(
                        userId, 
                        { socketId: socket.id },
                        { new: true }
                    );
                    
                    if (user) {
                        console.log(`✅ User ${userId} socket updated to ${socket.id}`);
                        socket.emit('join-success', { 
                            message: 'Connected successfully',
                            userType: 'user'
                        });
                    } else {
                        console.error(`❌ User ${userId} not found`);
                    }
                } else if (userType === 'captain') {
                    const captain = await captainModel.findByIdAndUpdate(
                        userId, 
                        { socketId: socket.id },
                        { new: true }
                    ).select('fullname socketId location');
                    
                    if (captain) {
                        console.log(`✅ Captain ${userId} socket updated to ${socket.id}`);
                        console.log(`   Location: [${captain.location?.coordinates?.[0]}, ${captain.location?.coordinates?.[1]}]`);
                        
                        // Join captain to a room
                        socket.join(`captain-${userId}`);
                        
                        // Send confirmation
                        socket.emit('join-success', { 
                            message: 'Connected successfully as captain',
                            socketId: socket.id,
                            userType: 'captain',
                            location: captain.location
                        });
                    } else {
                        console.error(`❌ Captain ${userId} not found`);
                    }
                }
            } catch (error) {
                console.error('❌ Error in join event:', error);
                socket.emit('join-error', { message: error.message });
            }
        });

        socket.on('update-location-captain', async (data) => {
            const { userId, location } = data;

            const lat = location.lat || location.ltd;
            const lng = location.lng || location.lon;

            if (!lat || !lng) {
                console.error('❌ Invalid location data:', location);
                return socket.emit('error', { message: 'Invalid location data' });
            }

            try {
                await captainModel.findByIdAndUpdate(
                    userId,
                    {
                        location: {
                            type: 'Point',
                            coordinates: [lng, lat]
                        }
                    }
                );

                console.log(`📍 Captain ${userId} location updated: [${lng}, ${lat}]`);
                socket.emit('location-updated', { success: true });
            } catch (error) {
                console.error('❌ Error updating location:', error);
            }
        });

        socket.on('disconnect', () => {
            console.log(`❌ Client disconnected: ${socket.id}`);
        });
    });
}

const sendMessageToSocketId = (socketId, messageObject) => {
    if (!socketId) {
        console.error('❌ No socket ID provided');
        return false;
    }

    if (!io) {
        console.error('❌ Socket.IO not initialized');
        return false;
    }

    console.log(`📤 Attempting to send to socket: ${socketId}`);
    console.log(`   Event: ${messageObject.event}`);

    // Check if socket exists
    const socket = io.sockets.sockets.get(socketId);
    
    if (!socket) {
        console.error(`❌ Socket ${socketId} not found`);
        console.log(`   Currently connected sockets:`);
        io.sockets.sockets.forEach((s, id) => {
            console.log(`   - ${id}`);
        });
        return false;
    }

    // Send the message
    socket.emit(messageObject.event, messageObject.data);
    console.log(`✅ Message "${messageObject.event}" sent to ${socketId}`);
    return true;
}

module.exports = { initializeSocket, sendMessageToSocketId };