require('dotenv').config();
const http = require('http');
const app = require('./app');
const { connectDB } = require('./config/db');
const { initSocket } = require('./services/socketService');
const Settings = require('./models/Settings');

const PORT = Number(process.env.PORT) || 5000;

if (!process.env.JWT_SECRET) {
  console.error('[FATAL] JWT_SECRET is not defined in environment variables.');
  process.exit(1);
}

const startServer = async () => {
  try {
    await connectDB();
    await Settings.getGlobal();

    const server = http.createServer(app);
    initSocket(server);

    server.listen(PORT, () => {
      console.log(
        `[Server] IT'S TIME API & Socket.IO listening on port ${PORT} (${process.env.NODE_ENV || 'development'})`
      );
    });

    const shutdown = (signal) => {
      console.log(`[Server] Received ${signal}. Closing gracefully...`);
      server.close(() => {
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (err) {
    console.error('[FATAL] Failed to start server:', err.message);
    process.exit(1);
  }
};

startServer();
