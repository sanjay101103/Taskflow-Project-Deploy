require('dotenv').config();
const http = require('http');
const { Server } = require('socket.io');

const app = require('./app');
const connectDB = require('./config/db');
const initSocket = require('./config/socket');

const PORT = process.env.PORT || 5000;

connectDB();

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || '*',
    methods: ['GET', 'POST'],
  },
});

initSocket(io);

// Make io accessible inside controllers via req.app.get('io')
app.set('io', io);

server.listen(PORT, () => {
  console.log(`TaskFlow API running on port ${PORT} [${process.env.NODE_ENV || 'development'}]`);
});

// Graceful shutdown - important for containerized/cloud environments
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully');
  server.close(() => process.exit(0));
});
