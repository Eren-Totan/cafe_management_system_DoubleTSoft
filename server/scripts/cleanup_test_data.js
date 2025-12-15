
import mongoose from 'mongoose';

const MONGODB_URI = 'mongodb://localhost:27017/cafe-management-system';

async function cleanup() {
    console.log('🧹 Starting Cleanup of Stress Test Data...');

    try {
        await mongoose.connect(MONGODB_URI);
        console.log('✅ Connected to DB');

        // Regex to match test cafes
        const pattern = /Stress|Mega/;

        // 1. Find Test Cafes
        const testCafes = await mongoose.connection.collection('caves').find({ name: { $regex: pattern } }).toArray();
        const cafeIds = testCafes.map(c => c._id);

        console.log(`found ${testCafes.length} test cafes.`);

        if (cafeIds.length === 0) {
            console.log('Toprak zaten temiz reis!');
            process.exit(0);
        }

        // 2. Delete Related Data
        console.log('🔥 Deleting Users...');
        await mongoose.connection.collection('users').deleteMany({ cafe: { $in: cafeIds } });

        console.log('🔥 Deleting Products...');
        const products = await mongoose.connection.collection('products').find({ cafe: { $in: cafeIds } }).toArray();
        const productIds = products.map(p => p._id);
        await mongoose.connection.collection('products').deleteMany({ cafe: { $in: cafeIds } });

        console.log('🔥 Deleting Orders...');
        await mongoose.connection.collection('orders').deleteMany({ cafe: { $in: cafeIds } });

        console.log('🔥 Deleting Tables...');
        await mongoose.connection.collection('tables').deleteMany({ cafe: { $in: cafeIds } });

        console.log('🔥 Deleting Cafes...');
        await mongoose.connection.collection('caves').deleteMany({ _id: { $in: cafeIds } });

        console.log('✨ Cleanup Complete! All test data vaporized.');

    } catch (err) {
        console.error('Cleanup failed:', err);
    } finally {
        await mongoose.disconnect();
        process.exit();
    }
}

cleanup();
