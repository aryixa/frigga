const mongoose = require('mongoose');

const DEFAULT_MONGO_URI = 'mongodb://127.0.0.1:27017/frigga';

/**
 * Connect to MongoDB using Mongoose.
 * @param {string} [uri] Optional MongoDB connection string overriding env/default.
 * @returns {Promise<typeof mongoose>}
 */
async function connectDB(uri) {
  const mongoUri =
    uri ||
    process.env.MONGO_URI ||
    process.env.MONGODB_URI ||
    DEFAULT_MONGO_URI;

  mongoose.set('strictQuery', true);

  const conn = await mongoose.connect(mongoUri);
  console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
  return conn;
}

/**
 * Close the active MongoDB connection gracefully.
 * @returns {Promise<void>}
 */
async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
    console.log('MongoDB connection closed.');
  }
}

module.exports = connectDB;
module.exports.connectDB = connectDB;
module.exports.disconnectDB = disconnectDB;
