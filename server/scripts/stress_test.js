
import mongoose from 'mongoose';
import axios from 'axios';
import jwt from 'jsonwebtoken';
import http from 'http';

// Optimize Axios with KeepAlive for high throughput
const httpAgent = new http.Agent({ keepAlive: true });
const apiClient = axios.create({
    httpAgent,
    baseURL: 'http://localhost:5000/api',
    timeout: 10000
});

// Models (Simplified for insertion)
const Schema = mongoose.Schema;
const CafeSchema = new Schema({ name: String, isLicenseActive: Boolean, licenseKey: String }, { strict: false });
const UserSchema = new Schema({ username: String, role: String, cafe: Schema.Types.ObjectId, fullName: String }, { strict: false });

const Cafe = mongoose.model('Cafe', CafeSchema);
const User = mongoose.model('User', UserSchema);

const MONGODB_URI = 'mongodb://localhost:27017/cafe-management-system';
const JWT_SECRET = 'gizli-anahtar';

// TEST CONFIGURATION (HIGH LOAD)
const CAFE_COUNT = 150;
const STAFF_PER_CAFE = 4;
const ORDERS_PER_CAFE = 1500; // Total 225,000 orders!
const CONCURRENCY = 50; // Simultaneous requests

async function runStressTest() {
    console.log('🚀 Starting SUPER MASSIVE Stress Test');
    console.log(`Target: ${CAFE_COUNT} Cafes x ${ORDERS_PER_CAFE} Orders = ${CAFE_COUNT * ORDERS_PER_CAFE} Total Orders`);
    console.log(`Staff: ${CAFE_COUNT * STAFF_PER_CAFE} Employees simulating work.`);

    try {
        await mongoose.connect(MONGODB_URI);
        console.log('✅ Connected to MongoDB');
    } catch (err) {
        console.error('DB Connection Failed', err);
        return;
    }

    const cafesContext = [];

    // 1. SEED DATA (Cafes + Staff)
    console.log('\n[1] Seeding Database (150 Cafes, 750 Users)...');
    const startSeed = Date.now();

    try {
        const cafeDocs = [];
        const userDocs = [];

        // Pre-calculate data to bulk insert
        for (let i = 0; i < CAFE_COUNT; i++) {
            const uniqueId = Math.floor(Math.random() * 100000000) + i;
            const licenseKey = `STRESS-MAX-${uniqueId}-${i}`;

            const cafe = new Cafe({
                name: `Mega Cafe ${uniqueId}`,
                isLicenseActive: true,
                licenseKey
            });
            cafeDocs.push(cafe);

            // Create 1 Admin + 4 Staff
            // Staff 1
            const staffTokens = [];
            for (let s = 0; s < STAFF_PER_CAFE; s++) {
                const user = new User({
                    username: `staff_${uniqueId}_${s}`,
                    fullName: `Waiter ${s}`,
                    role: s % 2 === 0 ? 'waiter' : 'cashier',
                    cafe: cafe._id
                });
                userDocs.push(user);

                const token = jwt.sign({ userId: user._id, role: user.role, cafeId: cafe._id }, JWT_SECRET);
                staffTokens.push(token);
            }

            cafesContext.push({ cafeId: cafe._id, staffTokens });
        }

        // Bulk Insert (Much faster)
        await Cafe.insertMany(cafeDocs);
        await User.insertMany(userDocs);
        console.log(`✅ Seeded DB in ${(Date.now() - startSeed) / 1000}s`);

        // 2. CREATE INVENTORY (1 Product per Cafe)
        console.log('\n[2] Setting up Menus...');
        // We use the first staff member to create the product via API (or DB for speed?)
        // Let's use API to be realistic about "system usage", but for 150 items we can parallelize.

        await Promise.all(cafesContext.map(async (ctx) => {
            try {
                const res = await apiClient.post('/products', {
                    name: "Stress Espresso",
                    price: 25,
                    category: "Coffee",
                    stock: 999999
                }, { headers: { Authorization: `Bearer ${ctx.staffTokens[0]}` } });
                ctx.productId = res.data._id;
            } catch (e) { /* Ignore */ }
        }));
        console.log(`✅ Menus Ready.`);

        // 3. FIRE ORDERS (The 225k Request Challenge)
        console.log('\n[3] 💥 STARTING ORDER STORM (This make take a while)...');
        const startTest = Date.now();
        let success = 0;
        let fails = 0;

        // Strategy: Process cafes in parallel, but limit total concurrency.
        // We can't queue 225k promises at once (RAM issue).
        // We will run a loop that keeps ~CONCURRENCY requests active.

        // Flatten all tasks: [{ token, productId }, ...]
        // Total items: 225,000
        // That array is too big? 225k objects is ~20MB, completely fine.

        const allTasks = [];
        cafesContext.forEach(ctx => {
            if (!ctx.productId) return;
            for (let i = 0; i < ORDERS_PER_CAFE; i++) {
                // Pick random staff
                const randomToken = ctx.staffTokens[i % STAFF_PER_CAFE];
                allTasks.push({ token: randomToken, productId: ctx.productId });
            }
        });

        console.log(`Queued ${allTasks.length} tasks. Executing with concurrency ${CONCURRENCY}...`);

        // Optimized Batch Runner
        for (let i = 0; i < allTasks.length; i += CONCURRENCY) {
            const batch = allTasks.slice(i, i + CONCURRENCY);
            await Promise.all(batch.map(async (task) => {
                try {
                    await apiClient.post('/orders', {
                        items: [{ product: task.productId, quantity: 1, name: "Stress Espresso", price: 25 }],
                        totalAmount: 25,
                        paymentMethod: 'cash'
                    }, { headers: { Authorization: `Bearer ${task.token}` } });
                    success++;
                } catch (err) {
                    fails++;
                }
            }));

            // Progress Bar
            if ((i + CONCURRENCY) % 5000 < CONCURRENCY) {
                const soFar = (Date.now() - startTest) / 1000;
                const rate = success / soFar;
                console.log(`  Processed ${i + CONCURRENCY} / ${allTasks.length} orders... (${rate.toFixed(0)} req/s)`);
            }
        }

        const duration = (Date.now() - startTest) / 1000;
        console.log(`\n\n------------------------------------------------`);
        console.log(`✅ MASSIVE TEST COMPLETE`);
        console.log(`Time: ${duration.toFixed(2)}s (${(duration / 60).toFixed(1)} min)`);
        console.log(`Avg Throughput: ${(success / duration).toFixed(2)} req/sec`);
        console.log(`Successful: ${success}`);
        console.log(`Failed: ${fails}`);
        console.log(`------------------------------------------------`);

    } catch (err) {
        console.error(err);
    } finally {
        await mongoose.disconnect();
        process.exit();
    }
}

runStressTest();
