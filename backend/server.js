'use strict';

require('dotenv').config();

const http = require('http');
const { validateEnvironment } = require('./config/environment');
const { testConnection }      = require('./config/db');
const { initSocket }          = require('./utils/socketManager');
const app                     = require('./app');

// Validate env vars before anything else
validateEnvironment();

const PORT = parseInt(process.env.PORT, 10) || 5000;

async function start() {
  // Test DB connectivity — exits on failure
  await testConnection();

  // Create HTTP server and attach Socket.io
  const httpServer = http.createServer(app);
  initSocket(httpServer);

  httpServer.listen(PORT, () => {
    console.log(`\n🚀  Server running on http://localhost:${PORT}`);
    console.log(`📋  API base:    http://localhost:${PORT}/api`);
    console.log(`🔌  WebSocket:   ws://localhost:${PORT}`);
    console.log(`🏥  Health:      http://localhost:${PORT}/api/health`);
    console.log(`🌍  Env:         ${process.env.NODE_ENV || 'development'}\n`);
  });

  // Graceful shutdown
  const shutdown = (signal) => {
    console.log(`\n${signal} received — shutting down gracefully...`);
    httpServer.close(() => {
      console.log('✅  HTTP server closed');
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT',  () => shutdown('SIGINT'));

  process.on('unhandledRejection', (reason) => {
    console.error('Unhandled Rejection:', reason);
  });
}

start();
