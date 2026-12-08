const mongoose = require('mongoose');

// Connect to local MongoDB using MONGO_URI from .env
const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
  } catch (err) {
    console.error('MongoDB connection error:', err.message);
    process.exit(1); // Stop server if DB connection fails
  }
};

module.exports = connectDB;
