const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    if (!process.env.MONGODB_URI) {
      console.log('⚠️  No MONGODB_URI found. Using mock database for development.');
      console.log('📝 To use MongoDB, set MONGODB_URI in your environment variables.');
      return { useMockDB: true };
    }

    const conn = await mongoose.connect(process.env.MONGODB_URI);
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
    return { useMockDB: false };
  } catch (error) {
    console.error('❌ Database connection error:', error.message);
    console.log('🔄 Falling back to mock database for development...');
    return { useMockDB: true };
  }
};

module.exports = connectDB;
