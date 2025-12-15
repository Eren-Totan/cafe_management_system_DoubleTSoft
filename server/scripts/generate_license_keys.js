import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Cafe from '../models/Cafe.js';

dotenv.config({ path: '../.env' }); // Adjust path if needed

const generateKey = () => Math.random().toString(36).substring(2, 10).toUpperCase();

const migrate = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/cafe-management-system');
        console.log('Validating Cafes...');

        const cafes = await Cafe.find({});

        for (const cafe of cafes) {
            if (!cafe.licenseKey) {
                cafe.licenseKey = generateKey();
                cafe.isLicenseActive = false; // Lock them so they must be activated
                await cafe.save();
                console.log(`Cafe updated: ${cafe.name} - Key: ${cafe.licenseKey}`);
            } else {
                console.log(`Cafe already has key: ${cafe.name} - Key: ${cafe.licenseKey}`);
            }
        }

        console.log('Migration Complete.');
        process.exit(0);
    } catch (error) {
        console.error('Migration Error:', error);
        process.exit(1);
    }
};

migrate();
