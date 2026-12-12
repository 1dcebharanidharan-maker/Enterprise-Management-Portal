'use strict';

const { Server } = require('socket.io');
const { verifyAccessToken } = require('./tokenUtils');

let io = null;

/**
 * Initialise Socket.io on the HTTP server.
 * Call once from server.js after the HTTP server is created.
 *
 * @param {import('http').Server} httpServer
 */
function initSocket(httpServer) {
  const allowedOrigins = (process.env.FRONTEND_URL || 'http://localhost:5173')
    .split(',')
    .map(o => o.trim());
  const isLocalDevOrigin = (origin) =>
    process.env.NODE_ENV !== 'production' && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);

  io = new Server(httpServer, {
    cors: {
      origin: (origin, cb) => {
        if (!origin || allowedOrigins.includes(origin) || isLocalDevOrigin(origin)) return cb(null, true);
        cb(new Error(`Socket CORS: origin "${origin}" not allowed`));
      },
      methods:     ['GET', 'POST'],
      credentials: true,
    },
    // Use websocket first, fallback to polling
    transports: ['websocket', 'polling'],
  });

  // ── Authentication middleware ──────────────────────────────────────────────
  // Client sends JWT access token as a handshake auth param:
  //   socket = io(url, { auth: { token: accessToken } })
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) {
      return next(new Error('Authentication required'));
    }
    try {
      const decoded = verifyAccessToken(token);
      socket.user = { id: decoded.id, email: decoded.email, role: decoded.role };
      next();
    } catch {
      next(new Error('Invalid or expired token'));
    }
  });

  // ── Connection handler ─────────────────────────────────────────────────────
  io.on('connection', (socket) => {
    const { id, email, role } = socket.user;

    // Each user joins their own private room: "user:<id>"
    socket.join(`user:${id}`);
    // Admins also join the admin broadcast room
    if (role === 'ADMIN') socket.join('room:admin');

    if (process.env.NODE_ENV !== 'test') {
      console.log(`[Socket] Connected: ${email} (id=${id}) — socket ${socket.id}`);
    }

    socket.on('disconnect', (reason) => {
      if (process.env.NODE_ENV !== 'test') {
        console.log(`[Socket] Disconnected: ${email} — ${reason}`);
      }
    });
  });

  console.log('✅  Socket.io initialised');
  return io;
}

/**
 * Send a notification to a specific user in real time.
 * Also persists it to the database via activityLogger.createNotification.
 *
 * @param {object} opts
 * @param {number}  opts.userId
 * @param {string}  opts.title
 * @param {string}  opts.message
 * @param {string}  [opts.type]  info | success | warning | error
 */
async function emitNotificationToUser({ userId, title, message, type = 'info' }) {
  // Persist to DB first
  const { createNotification } = require('./activityLogger');
  await createNotification({ userId, title, message, type });

  // Then push live to the user's socket room if they are connected
  if (io) {
    io.to(`user:${userId}`).emit('notification:new', {
      title,
      message,
      type,
      created_at: new Date().toISOString(),
    });
  }
}

/**
 * Broadcast an event to all connected admins.
 * Used for live activity log updates.
 *
 * @param {string} event  — event name e.g. 'activity:new'
 * @param {object} data
 */
function broadcastToAdmins(event, data) {
  if (io) {
    io.to('room:admin').emit(event, data);
  }
}

/**
 * Get the initialised Socket.io instance.
 * Returns null if initSocket has not been called yet.
 */
function getIO() {
  return io;
}

module.exports = { initSocket, emitNotificationToUser, broadcastToAdmins, getIO };
