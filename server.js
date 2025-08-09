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

// Middleware
app.use(cors());
app.use(express.json());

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

// Socket.IO setup
const io = new Server(server, {
  cors: {
    origin: "http://localhost:5173", // Vite dev server
    methods: ["GET", "POST"]
  }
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