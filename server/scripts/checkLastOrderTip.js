import mongoose from 'mongoose';
import Order from '../models/Order.js';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '../../.env') });

const checkLastOrder = async () => {
    try {
        const MONGO_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/cafe-management-system';
        await mongoose.connect(MONGO_URI);
        console.log('Connected to MongoDB');

        const lastOrder = await Order.findOne({ status: 'completed' }).sort({ updatedAt: -1 });

        if (lastOrder) {
            console.log('Last Completed Order:');
            console.log(`ID: ${lastOrder._id}`);
            console.log(`Total Amount: ${lastOrder.totalAmount}`);
            console.log(`Tip: ${lastOrder.tip}`);
            console.log(`Payment Method: ${lastOrder.paymentMethod}`);
            console.log(`Cafe ID: ${lastOrder.cafe}`);
            console.log(`Updated At: ${lastOrder.updatedAt}`);
        } else {
            console.log('No completed orders found.');
        }

        const users = await mongoose.connection.db.collection('users').find({}).toArray();
        console.log('\nUsers:');
        users.forEach(u => {
            console.log(`${u.username} (${u.role}): Cafe ID: ${u.cafe}`);
        });

        const cafeId = users.find(u => u.username === 'eren').cafe;
        console.log(`\nRunning Aggregation for Cafe ID: ${cafeId}`);

        const start = new Date();
        start.setDate(start.getDate() - 30);

        const pipeline = [
            { $match: { cafe: cafeId, status: 'completed', createdAt: { $gte: start } } },
            { $group: { _id: null, totalTips: { $sum: '$tip' } } }
        ];

        const result = await Order.aggregate(pipeline);
        console.log('Aggregation Result:', result);

    } catch (error) {
        console.error('Error:', error);
    } finally {
        await mongoose.disconnect();
    }
};

checkLastOrder();
