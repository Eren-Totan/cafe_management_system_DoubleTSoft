import mongoose from 'mongoose';
import User from '../models/User.js';
import dotenv from 'dotenv';

dotenv.config();

const resetUsers = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/cafe-db');
        console.log('Connected to MongoDB');

        // Delete all users except founder
        const result = await User.deleteMany({ role: { $ne: 'founder' } });
        console.log(`Deleted ${result.deletedCount} users. Founder preserved.`);

        process.exit(0);
    } catch (error) {
        console.error('Error resetting users:', error);
        process.exit(1);
    }
};

resetUsers();
