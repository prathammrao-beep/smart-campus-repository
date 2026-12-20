const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

let ioInstance = null;

const parseOrigins = () => {
  const configured = (process.env.CORS_ORIGINS || process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return configured;
};

const initSocket = (httpServer) => {
  const allowedOrigins = parseOrigins();
  ioInstance = new Server(httpServer, {
    cors: {
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        // Allow localhost dev origins seamlessly
        if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
          return callback(null, true);
        }
        return callback(new Error('Socket origin not allowed'));
      },
      credentials: true,
    },
  });

  ioInstance.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token || socket.handshake.query?.token;
      if (!token) {
        return next(new Error('Authentication token required'));
      }
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select('_id fullName role isActive');
      if (!user || !user.isActive) {
        return next(new Error('Unauthorized user'));
      }
      socket.user = {
        id: user._id.toString(),
        fullName: user.fullName,
        role: user.role,
      };
      next();
    } catch (_err) {
      next(new Error('Invalid authentication token'));
    }
  });

  ioInstance.on('connection', (socket) => {
    const { id, role } = socket.user;
    socket.join(`user:${id}`);
    socket.join(`role:${role}`);
    socket.join('authenticated');

    socket.on('disconnect', () => {
      // Rooms cleaned automatically by Socket.IO
    });
  });

  return ioInstance;
};

const getIO = () => ioInstance;

const emitToUser = (userId, event, payload) => {
  if (!ioInstance || !userId) return;
  ioInstance.to(`user:${userId.toString()}`).emit(event, payload);
};

const emitToRole = (role, event, payload) => {
  if (!ioInstance) return;
  ioInstance.to(`role:${role}`).emit(event, payload);
};

const emitToAll = (event, payload) => {
  if (!ioInstance) return;
  ioInstance.to('authenticated').emit(event, payload);
};

module.exports = {
  initSocket,
  getIO,
  emitToUser,
  emitToRole,
  emitToAll,
};
