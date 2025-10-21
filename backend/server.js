const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const { createServer } = require('http');
const { Server } = require('socket.io');
require('dotenv').config();

// Debug environment variables
console.log('[ENV DEBUG] GOOGLE_API_KEY:', process.env.GOOGLE_API_KEY ? 'SET' : 'NOT SET');
console.log('[ENV DEBUG] NODE_ENV:', process.env.NODE_ENV || 'undefined');

// Import database connection
const connectDB = require('./config/database');

// Import Route files
const authRoutes = require('./routes/auth');
const issueRoutes = require('./routes/issues');
const analyticsRoutes = require('./routes/analytics');
const gamificationRoutes = require('./routes/gamification');
const aiRoutes = require('./routes/ai');
const aiAgentRoutes = require('./routes/aiAgent');
const staffRoutes = require('./routes/staff');
const userRoutes = require('./routes/users');
const transcribeRoutes = require('./routes/transcribe');
const iotRoutes = require('./routes/iot');
const communityRoutes = require('./routes/community');
const clusterRoutes = require('./routes/clusters');

// Import middleware
const errorHandler = require('./middleware/errorHandler');

// Connect to database
let dbMode;
connectDB().then((result) => {
  dbMode = result;
  console.log('Database mode:', dbMode.useMockDB ? 'Mock Database' : 'MongoDB');
}).catch((error) => {
  console.error('Database connection failed:', error);
  dbMode = { useMockDB: true };
});

const app = express();
const server = createServer(app);

// Initialize Socket.IO
const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    methods: ["GET", "POST"]
  }
});

// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      imgSrc: ["'self'", "data:", "https:"],
      scriptSrc: ["'self'"],
      connectSrc: ["'self'", "ws:", "wss:"]
    }
  }
}));

// CORS configuration
app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:5173",
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));

// Compression middleware
app.use(compression());

// Logging middleware
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined'));
}

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());

// Serve static files from uploads directory
app.use('/uploads', express.static('uploads'));

// Rate limiting disabled for development/testing per request
// app.use(apiRateLimit);

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'SIH2025 Civic Platform API is running',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
    version: '1.0.0'
  });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/issues', issueRoutes);
app.use('/api/iot', iotRoutes);
app.use('/api/users', userRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/gamification', gamificationRoutes);
app.use('/api/staff', require('./routes/staffRoutes'));
app.use('/api/transcribe', transcribeRoutes);
app.use('/api/clusters', clusterRoutes);

// AI routes
app.use('/api/ai', require('./routes/ai'));
app.use('/api/ai-agent', aiAgentRoutes);

// Community routes
app.use('/api/community', communityRoutes);

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  // Join user to their ward room for real-time updates
  socket.on('join-ward', (ward) => {
    socket.join(`ward-${ward}`);
    console.log(`User ${socket.id} joined ward ${ward}`);
  });

  // Join user to issue-specific room
  socket.on('join-issue', (issueId) => {
    socket.join(`issue-${issueId}`);
    console.log(`User ${socket.id} joined issue ${issueId}`);
  });

  // Handle issue updates
  socket.on('issue-update', (data) => {
    socket.to(`issue-${data.issueId}`).emit('issue-updated', data);
  });

  // Handle IoT device updates
  socket.on('iot-update', (data) => {
    socket.to(`ward-${data.ward}`).emit('iot-device-updated', data);
  });

  // Handle disconnection
  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

// Make io and database mode accessible to routes
app.use((req, res, next) => {
  req.io = io;
  req.dbMode = dbMode || { useMockDB: true };
  next();
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`
  });
});

// Error handling middleware
app.use(errorHandler);

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received. Shutting down gracefully...');
  server.close(() => {
    console.log('Process terminated');
    mongoose.connection.close();
  });
});

process.on('SIGINT', () => {
  console.log('SIGINT received. Shutting down gracefully...');
  server.close(() => {
    console.log('Process terminated');
    mongoose.connection.close();
  });
});

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`
🚀 SIH2025 Samaaj Setu Backend Server Running!
📍 Port: ${PORT}
🌍 Environment: ${process.env.NODE_ENV}
🔗 API URL: http://localhost:${PORT}
📊 Health Check: http://localhost:${PORT}/health
  `);
});

module.exports = { app, server, io };
