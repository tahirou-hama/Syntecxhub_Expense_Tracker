const mongoose = require('mongoose');
const connectDB = async() => {
    try {
        const mongoUri = process.env.MONGODB_URI;

        if (!mongoUri) {
            throw new Error('MONGODB_URI is missing from the environment variables.');
        }

        await mongoose.connect(mongoUri);
        console.log(`MongoDB connected successfully: ${mongoose.connection.host}`);
    } catch (error) {
        console.error('MongoDB connection failed:', error.message);
        throw error;
    }
};

module.exports = connectDB;