import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from '../models/User.js';

dotenv.config();

const wipeUsers = async () => {
    try {
        await mongoose.connect('mongodb://localhost:27017/cafe-management-system');
        console.log('Connected to MongoDB');

        const result = await User.deleteMany({ role: { $ne: 'founder' } });
        console.log(`Deleted ${result.deletedCount} non-founder users.`);

        process.exit(0);
    } catch (error) {
        console.error('Error:', error);
        process.exit(1);
    }
};

wipeUsers();
