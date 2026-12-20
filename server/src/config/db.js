const mongoose = require('mongoose');

let dbStatus = {
  connected: false,
  mode: 'disconnected',
  host: '',
  name: '',
};

const connectDB = async () => {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/smart_campus_repository';
  const isAtlas = uri.startsWith('mongodb+srv://') || uri.includes('mongodb.net');

  mongoose.set('strictQuery', true);

  mongoose.connection.on('connected', () => {
    dbStatus = {
      connected: true,
      mode: isAtlas ? 'atlas' : 'local',
      host: mongoose.connection.host,
      name: mongoose.connection.name,
    };
    console.log(
      `[DB] Connected to MongoDB (${dbStatus.mode.toUpperCase()}) -> ${dbStatus.host}/${dbStatus.name}`
    );
  });

  mongoose.connection.on('error', (err) => {
    dbStatus.connected = false;
    console.error('[DB] MongoDB connection error:', err.message);
  });

  mongoose.connection.on('disconnected', () => {
    dbStatus.connected = false;
    console.warn('[DB] MongoDB disconnected');
  });

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 8000,
    autoIndex: true,
  });

  return mongoose.connection;
};

const getDBStatus = () => ({ ...dbStatus });

module.exports = { connectDB, getDBStatus };
