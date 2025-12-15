import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

const API_URL = 'http://localhost:5000/api';

const runVerification = async () => {
    try {
        console.log('Starting verification...');

        // 1. Login as Founder
        console.log('Logging in as Founder...');
        const founderRes = await axios.post(`${API_URL}/auth/login`, {
            username: 'founder',
            password: 'founder123'
        });
        const founderToken = founderRes.data.token;
        console.log('Founder logged in.');

        // 2. Create Cafe
        console.log('Creating Cafe...');
        const cafeRes = await axios.post(`${API_URL}/cafes`, {
            name: 'Test Cafe 2',
            address: 'Test Address 2',
            contactNumber: '1234567890'
        }, {
            headers: { Authorization: `Bearer ${founderToken}` }
        });
        const cafeId = cafeRes.data._id;
        console.log(`Cafe created: ${cafeId}`);

        // 3. Create Admin for Cafe
        console.log('Creating Admin for Cafe...');
        const adminUsername = `admin_${Date.now()}`;
        await axios.post(`${API_URL}/cafes/${cafeId}/admin`, {
            username: adminUsername,
            password: 'password123',
            fullName: 'Test Admin'
        }, {
            headers: { Authorization: `Bearer ${founderToken}` }
        });
        console.log('Admin created.');

        // 4. Login as Admin
        console.log('Logging in as Admin...');
        const adminRes = await axios.post(`${API_URL}/auth/login`, {
            username: adminUsername,
            password: 'password123'
        });
        const adminToken = adminRes.data.token;
        console.log('Admin logged in.');

        // 5. Create User (Cashier)
        console.log('Creating Cashier...');
        const cashierUsername = `cashier_${Date.now()}`;
        const cashierRes = await axios.post(`${API_URL}/users`, {
            username: cashierUsername,
            password: 'password123',
            fullName: 'Test Cashier',
            role: 'cashier',
            salaryType: 'monthly',
            salaryAmount: 5000
        }, {
            headers: { Authorization: `Bearer ${adminToken}` }
        });
        const cashierId = cashierRes.data._id;
        console.log(`Cashier created: ${cashierId}`);

        // 6. Login as Cashier (CRITICAL CHECK FOR DOUBLE HASHING)
        console.log('Logging in as Cashier...');
        await axios.post(`${API_URL}/auth/login`, {
            username: cashierUsername,
            password: 'password123'
        });
        console.log('Cashier logged in successfully! Password hashing is correct.');

        // 7. Delete User
        console.log('Deleting Cashier...');
        await axios.delete(`${API_URL}/users/${cashierId}`, {
            headers: { Authorization: `Bearer ${adminToken}` }
        });
        console.log('Cashier deleted.');

        // 8. Verify Deletion
        console.log('Verifying deletion...');
        const usersRes = await axios.get(`${API_URL}/users`, {
            headers: { Authorization: `Bearer ${adminToken}` }
        });
        const found = usersRes.data.find(u => u._id === cashierId);
        if (found) {
            throw new Error('Cashier still exists!');
        }
        console.log('Verification successful! User is gone.');

    } catch (error) {
        console.error('Verification failed:', error.response?.data || error.message);
        process.exit(1);
    }
};

runVerification();
