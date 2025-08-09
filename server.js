const express = require('express');
const cors = require('cors');
const { createServer } = require('http');
const { Server } = require('socket.io');
const connectDB = require('./config/db');
require('dotenv').config();

const app = express();
const server = createServer(app);

// Connect to MongoDB
connectDB();

// Middleware - Enhanced CORS for mobile and production
const corsOptions = {
  origin: [
    'http://localhost:5173',     // Local development
    'http://localhost:3000',     // Alternative local dev
    'https://edupischooll.netlify.app', // Production frontend
    'https://edupischooll.netlify.app/', // With trailing slash
  ],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: [
    'Content-Type', 
    'Authorization', 
    'X-Requested-With',
    'Accept',
    'Origin'
  ],
  optionsSuccessStatus: 200 // For legacy browser support
};

app.use(cors(corsOptions));
app.use(express.json());

// Additional middleware for mobile compatibility
app.use((req, res, next) => {
  // Set additional CORS headers for mobile browsers
  res.header('Access-Control-Allow-Credentials', 'true');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
  
  // Handle preflight OPTIONS requests
  if (req.method === 'OPTIONS') {
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    return res.status(200).end();
  }
  
  next();
});

// Mobile diagnostic endpoint
app.get('/api/mobile-test', (req, res) => {
  res.json({
    message: 'Mobile connectivity test successful!',
    timestamp: new Date().toISOString(),
    userAgent: req.get('User-Agent'),
    origin: req.get('Origin'),
    headers: req.headers,
    mobile: {
      isMobile: /Mobile|Android|iPhone|iPad/.test(req.get('User-Agent') || ''),
      corsEnabled: true,
      httpsEnabled: req.secure || req.get('X-Forwarded-Proto') === 'https'
    }
  });
});

// Routes
app.use('/api/courses', require('./routes/courses'));
app.use('/api/registrations', require('./routes/registrations'));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/student-auth', require('./routes/student-auth'));
app.use('/api/curriculum', require('./routes/curriculum'));
app.use('/api/assessments', require('./routes/assessments'));
app.use('/api/enrollments', require('./routes/enrollments'));
app.use('/api/progress', require('./routes/progress'));
app.use('/api/forums', require('./routes/forums'));
app.use('/api/announcements', require('./routes/announcements'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/demo-requests', require('./routes/demoRequests'));

// Socket.IO setup - Enhanced CORS for mobile and production
const io = new Server(server, {
  cors: {
    origin: [
      'http://localhost:5173',     // Local development
      'http://localhost:3000',     // Alternative local dev
      'https://edupischooll.netlify.app', // Production frontend
      'https://edupischooll.netlify.app/', // With trailing slash
    ],
    methods: ["GET", "POST"],
    credentials: true,
    allowedHeaders: ["Content-Type", "Authorization"]
  },
  allowEIO3: true, // Enable Engine.IO v3 compatibility for older clients
  transports: ['websocket', 'polling'] // Allow both transport methods
});

// Store connected students for targeted notifications
const connectedStudents = new Map();

io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);

  // Student authentication and registration
  socket.on('student_auth', (data) => {
    const { studentId, studentName } = data;
    connectedStudents.set(socket.id, { studentId, studentName });
    console.log(`Student ${studentName} (${studentId}) connected`);
  });

  // Handle disconnection
  socket.on('disconnect', () => {
    const student = connectedStudents.get(socket.id);
    if (student) {
      console.log(`Student ${student.studentName} disconnected`);
      connectedStudents.delete(socket.id);
    }
  });
});

// Make io available globally for announcement routes
global.io = io;
global.connectedStudents = connectedStudents;

// Basic route
app.get('/', (req, res) => {
  res.json({ message: 'Edupi School API is running!' });
});

const PORT = 8000;

server.listen(PORT, () => {
  console.log(`🚀 Edupi School server running on port ${PORT}`);
  console.log(`🌟 MongoDB connected to: ${process.env.MONGODB_URI}`);
  console.log('🔔 Socket.IO server ready for real-time notifications');
});