import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';

// Import routes
import authRoutes from './routes/authRoutes.js';
import chatRoutes from './routes/chatRoutes.js';
import rideRoutes from './routes/rideRoutes.js';
import userRoutes from './routes/userRoutes.js';

// Import models
import User from './models/User.js';

// Load environment variables
dotenv.config();

// Initialize Express app
const app = express();
const httpServer = createServer(app);

// Initialize Socket.IO with CORS
const io = new Server(httpServer, {
  cors: {
    origin: [
      process.env.CLIENT_URL_RIDER || 'http://localhost:5173',
      process.env.CLIENT_URL_DRIVER || 'http://localhost:5174'
    ],
    methods: ['GET', 'POST'],
    credentials: true
  }
});

// Make io globally accessible
global.io = io;

// Middleware
app.use(cors({
  origin: [
    process.env.CLIENT_URL_RIDER || 'http://localhost:5173',
    process.env.CLIENT_URL_DRIVER || 'http://localhost:5174'
  ],
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api', chatRoutes);
app.use('/api/rides', rideRoutes);
app.use('/api/users', userRoutes);

// Health check
app.get('/', (req, res) => {
  res.json({ 
    success: true, 
    message: 'UniRide Backend API is running',
    timestamp: new Date().toISOString()
  });
});

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log(`✅ Client connected: ${socket.id}`);

  // Handle user joining with their ID
  socket.on('user-online', async (data) => {
    try {
      const { userId, role } = data;
      
      // Update user's socket ID
      await User.findByIdAndUpdate(userId, { 
        socketId: socket.id 
      });

      socket.userId = userId;
      socket.userRole = role;

      console.log(`👤 User ${userId} (${role}) is online with socket ${socket.id}`);

      // If driver, join drivers room
      if (role === 'driver') {
        socket.join('drivers');
      }
    } catch (error) {
      console.error('User online error:', error);
    }
  });

  // Handle driver location updates
  socket.on('update-location', async (data) => {
    try {
      const { userId, lat, lng } = data;
      
      await User.findByIdAndUpdate(userId, {
        currentLocation: { lat, lng }
      });

      // Broadcast to riders who might be tracking this driver
      socket.broadcast.emit('driver-location-update', {
        driverId: userId,
        location: { lat, lng }
      });
    } catch (error) {
      console.error('Update location error:', error);
    }
  });

  // Handle ride request broadcast (from ride controller)
  socket.on('broadcast-ride-request', (data) => {
    // Send to all drivers
    io.to('drivers').emit('new-ride-request', data);
  });

  // Handle disconnection
  socket.on('disconnect', async () => {
    try {
      if (socket.userId) {
        await User.findByIdAndUpdate(socket.userId, { 
          socketId: null 
        });
        console.log(`❌ User ${socket.userId} disconnected`);
      } else {
        console.log(`❌ Client disconnected: ${socket.id}`);
      }
    } catch (error) {
      console.error('Disconnect error:', error);
    }
  });
});

// Database connection
mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log('✅ MongoDB connected successfully');
    
    // Start server
    const PORT = process.env.PORT || 5000;
    httpServer.listen(PORT, () => {
      console.log(`\n🚀 UniRide Backend running on port ${PORT}`);
      console.log(`📱 Rider Client: ${process.env.CLIENT_URL_RIDER}`);
      console.log(`🚗 Driver Client: ${process.env.CLIENT_URL_DRIVER}`);
      console.log(`\n⚡ Socket.IO ready for real-time connections\n`);
    });
  })
  .catch((error) => {
    console.error('❌ MongoDB connection error:', error);
    process.exit(1);
  });

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
  console.error('❌ Unhandled Promise Rejection:', err);
  httpServer.close(() => process.exit(1));
});
