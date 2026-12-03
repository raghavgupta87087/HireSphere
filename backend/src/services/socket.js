const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');

let io = null;

const initSocket = (httpServer) => {
  const allowedOrigins = process.env.CLIENT_URL
    ? process.env.CLIENT_URL.split(',').map((o) => o.trim())
    : true;

  io = new Server(httpServer, {
    cors: {
      origin: allowedOrigins,
      credentials: true,
    },
  });

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next();
    try {
      const decoded = jwt.verify(
        token,
        process.env.JWT_SECRET || 'hiresphere-dev-secret-change-me'
      );
      socket.userId = String(decoded.id);
    } catch (err) {
      // Allow connection without user room if token invalid
    }
    next();
  });

  io.on('connection', (socket) => {
    if (socket.userId) {
      socket.join(`user:${socket.userId}`);
    }

    socket.on('join', (userId) => {
      if (userId && (!socket.userId || String(socket.userId) === String(userId))) {
        socket.join(`user:${userId}`);
      }
    });
  });

  return io;
};

const emitToUser = (userId, event, payload) => {
  if (!io || !userId) return;
  io.to(`user:${String(userId)}`).emit(event, payload);
};

module.exports = { initSocket, emitToUser };
