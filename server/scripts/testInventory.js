import mongoose from 'mongoose';
import Ingredient from '../models/Ingredient.js';
import Product from '../models/Product.js';
import Order from '../models/Order.js';
import Cafe from '../models/Cafe.js';
import InventoryService from '../services/InventoryService.js';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '../../.env') });
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/cafe-management-system';

const runTest = async () => {
    console.log('🚀 Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);

    // Check for Replica Set
    const admin = mongoose.connection.db.admin();
    const serverStatus = await admin.serverStatus();
    const isReplicaSet = !!serverStatus.repl;

    console.log(`✅ Connected. Replica Set: ${isReplicaSet ? 'YES' : 'NO (Transactions disabled for setup)'}`);

    // Helper for atomic-like setup if transactions fail
    const withTransactionIfPossible = async (callback) => {
        if (isReplicaSet) {
            const session = await mongoose.startSession();
            session.startTransaction();
            try {
                const res = await callback(session);
                await session.commitTransaction();
                return res;
            } catch (err) {
                await session.abortTransaction();
                throw err;
            } finally {
                session.endSession();
            }
        } else {
            return await callback(null);
        }
    };

    try {
        console.log('📦 Setting up Test Data...');

        let cafeId, milkId, latteId, orderId;

        await withTransactionIfPossible(async (session) => {
            // 1. Create Mock Cafe
            const cafe = await Cafe.create([{ name: 'Test Cafe ' + Date.now(), licenseKey: 'TEST' }], { session });
            cafeId = cafe[0]._id;

            // 2. Create Ingredient (Milk)
            const milk = await Ingredient.create([{
                name: 'Test Milk',
                unit: 'lt',
                currentStock: 10,
                costPerUnit: 20,
                cafe: cafeId
            }], { session });
            milkId = milk[0]._id;

            // 3. Create Product (Latte)
            const latte = await Product.create([{
                name: 'Test Latte',
                price: 50,
                category: 'hot-drinks',
                cafe: cafeId,
                recipe: [{
                    ingredient: milkId,
                    amount: 0.2
                }]
            }], { session });
            latteId = latte[0]._id;

            // 4. Create Order
            const order = await Order.create([{
                items: [{
                    product: latteId,
                    name: 'Test Latte',
                    quantity: 5,
                    price: 50
                }],
                totalAmount: 250,
                paymentMethod: 'cash',
                cafe: cafeId,
                status: 'completed'
            }], { session });
            orderId = order[0]._id;
        });

        console.log(`📝 Order Created: ${orderId}. Requires 1.0L Milk.`);

        // ---------------------------------------------------------
        // TEST 1: Process Valid Order
        // ---------------------------------------------------------
        console.log('\n🔹 TEST 1: Processing Order (Should Success)...');
        await InventoryService.processOrderInventory(orderId.toString());

        const milkAfter = await Ingredient.findById(milkId);
        console.log(`✅ Stock After: ${milkAfter.currentStock} (Expected: 9)`);

        const orderAfter = await Order.findById(orderId);
        console.log(`✅ Order Total Cost: ${orderAfter.totalCost} (Expected: 20)`);

        // ---------------------------------------------------------
        // TEST 2: Process Invalid Order
        // ---------------------------------------------------------
        console.log('\n🔹 TEST 2: Processing Huge Order (Should Fail)...');
        // Create huge order (no transaction needed for simple create)
        const hugeOrder = await Order.create({
            items: [{
                product: latteId,
                name: 'Test Latte',
                quantity: 100,
                price: 50
            }],
            totalAmount: 5000,
            paymentMethod: 'cash',
            cafe: cafeId,
            status: 'completed'
        });

        try {
            await InventoryService.processOrderInventory(hugeOrder._id.toString());
            console.error('❌ ERROR: Should have failed!');
        } catch (error) {
            console.log(`✅ Expected Error Caught: ${error.message}`);
        }

        // Cleanup
        // await Cafe.deleteOne({ _id: cafeId });
        // await Ingredient.deleteMany({ cafe: cafeId });

        console.log('\n🎉 All Tests Completed.');

    } catch (error) {
        console.error('❌ Test Failed:', error);
    } finally {
        await mongoose.disconnect();
    }
};

runTest();
