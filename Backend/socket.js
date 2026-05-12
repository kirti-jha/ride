const socketIo = require('socket.io');
const userModel = require('./models/user.model');
const captainModel = require('./models/captain.model');
const { isDemoMode } = require('./config/runtime');
const demoStore = require('./store/demo-store');

let io;

function initializeSocket(server) {
    io = socketIo(server, {
        cors: {
            origin: '*',
            methods: [ 'GET', 'POST' ]
        }
    });

    io.on('connection', (socket) => {
        console.log(`Client connected: ${socket.id}`);


        socket.on('join', async (data) => {
            const { userId, userType } = data;

            if (userType === 'user') {
                if (isDemoMode()) {
                    await demoStore.updateUser(userId, { socketId: socket.id });
                } else {
                    await userModel.findByIdAndUpdate(userId, { socketId: socket.id });
                }
            } else if (userType === 'captain') {
                if (isDemoMode()) {
                    await demoStore.updateCaptain(userId, {
                        socketId: socket.id,
                        status: 'active'
                    });
                } else {
                    await captainModel.findByIdAndUpdate(userId, {
                        socketId: socket.id,
                        status: 'active'
                    });
                }
            }
        });


        socket.on('update-location-captain', async (data) => {
            const { userId, location } = data;

            if (!location || !location.ltd || !location.lng) {
                return socket.emit('error', { message: 'Invalid location data' });
            }

            if (isDemoMode()) {
                await demoStore.updateCaptain(userId, {
                    location: {
                        ltd: location.ltd,
                        lng: location.lng
                    }
                });
            } else {
                await captainModel.findByIdAndUpdate(userId, {
                    location: {
                        ltd: location.ltd,
                        lng: location.lng
                    }
                });
            }
        });

        socket.on('disconnect', () => {
            console.log(`Client disconnected: ${socket.id}`);
        });
    });
}

const sendMessageToSocketId = (socketId, messageObject) => {

console.log(messageObject);

    if (io) {
        io.to(socketId).emit(messageObject.event, messageObject.data);
    } else {
        console.log('Socket.io not initialized.');
    }
}

module.exports = { initializeSocket, sendMessageToSocketId };
