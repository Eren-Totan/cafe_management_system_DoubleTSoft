import axios from 'axios';

const BASE_URL = 'http://localhost:5000/api';

async function runTest() {
    try {
        console.log('=== STARTING CONCURRENCY TEST ===');

        // 1. Login as Founder
        console.log('1. Logging in as Founder...');
        try {
            await axios.get(`${BASE_URL}/auth/setup-founder`);
        } catch (e) { }

        const founderRes = await axios.post(`${BASE_URL}/auth/login`, {
            username: 'founder',
            password: 'founder123'
        });
        const founderToken = founderRes.data.token;
        console.log('Founder logged in.');

        // 2. Create Cafe
        console.log('2. Creating Temp Cafe...');
        const cafeRes = await axios.post(`${BASE_URL}/cafes`, {
            name: `ConcurrencyCafe_${Date.now()}`,
            address: 'Test Address',
            contactNumber: '000'
        }, { headers: { Authorization: `Bearer ${founderToken}` } });
        const cafeId = cafeRes.data._id;
        const licenseKey = cafeRes.data.licenseKey;
        console.log(`Cafe created: ${cafeId}, License Key: ${licenseKey}`);

        // 3. Create Admin
        console.log('3. Creating Admin...');
        const adminUsername = `admin_${Date.now()}`;
        await axios.post(`${BASE_URL}/cafes/${cafeId}/admin`, {
            username: adminUsername,
            password: 'password123',
            fullName: 'Test Admin'
        }, { headers: { Authorization: `Bearer ${founderToken}` } });
        console.log('Admin created.');

        // 4. Login as Admin
        console.log('4. Logging in as Admin...');
        const adminRes = await axios.post(`${BASE_URL}/auth/login`, {
            username: adminUsername,
            password: 'password123'
        });
        const token = adminRes.data.token;
        const headers = { Authorization: `Bearer ${token}` };
        console.log('Admin logged in.');

        // 4b. Verify License
        console.log('4b. Activating License...');
        await axios.post(`${BASE_URL}/cafes/verify-license`, { licenseKey }, { headers });
        console.log('License activated.');

        // 5. Create Product (Needed for order)
        console.log('5. Creating Test Product...');
        const productRes = await axios.post(`${BASE_URL}/products`, {
            name: 'Concurrency Coffee',
            price: 100,
            category: 'coffee',
            stock: 100
        }, { headers });
        const productId = productRes.data._id;

        // 6. Create Order (Cashier)
        console.log('6. Creating Test Order...');
        const orderRes = await axios.post(`${BASE_URL}/orders`, {
            items: [{ product: productId, quantity: 1, name: 'Concurrency Coffee', price: 100 }],
            totalAmount: 100,
            paymentMethod: 'cash'
        }, { headers });
        const orderId = orderRes.data._id;
        console.log(`Order created: ${orderId}`);

        // 7. Concurrent Requests
        console.log('7. Sending CONCURRENT status updates (Kitchen & Bar)...');
        const req1 = axios.put(`${BASE_URL}/orders/${orderId}/status`, { status: 'active', target: 'kitchen' }, { headers });
        const req2 = axios.put(`${BASE_URL}/orders/${orderId}/status`, { status: 'active', target: 'bar' }, { headers });

        await Promise.all([req1, req2]);
        console.log('Requests completed.');

        // 8. Verify
        console.log('8. Verifying final state...');
        const finalOrderRes = await axios.get(`${BASE_URL}/orders?status=active,pending`, { headers });
        const finalOrder = finalOrderRes.data.find(o => o._id === orderId);

        if (finalOrder) {
            console.log('Final Order State:', {
                kitchenStatus: finalOrder.kitchenStatus,
                barStatus: finalOrder.barStatus,
                status: finalOrder.status
            });

            if (finalOrder.kitchenStatus === 'active' && finalOrder.barStatus === 'active') {
                console.log('✅ TEST PASSED: Both statuses are active! (No Race Condition)');
            } else {
                console.error('❌ TEST FAILED: One status overwrote the other!');
                console.error('Expected: active, active');
                console.error(`Received: ${finalOrder.kitchenStatus}, ${finalOrder.barStatus}`);
                process.exit(1);
            }
        } else {
            console.error('❌ Limit: Order not found.');
            process.exit(1);
        }

    } catch (error) {
        console.error('Test Failed:', error.response ? error.response.data : error.message);
        process.exit(1);
    }
}

runTest();
