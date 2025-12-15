// Force Deploy v3 - AUREX Rebrand
import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import fs from 'fs';
import authRoutes from './routes/authRoutes.js';
import productRoutes from './routes/productRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import userRoutes from './routes/userRoutes.js';
import reportRoutes from './routes/reportRoutes.js';
import tableRoutes from './routes/tableRoutes.js';
import cafeRoutes from './routes/cafeRoutes.js';
import founderRoutes from './routes/founderRoutes.js';
import expenseRoutes from './routes/expenseRoutes.js';
import inventoryRoutes from './routes/inventoryRoutes.js';
import supplyOrderRoutes from './routes/supplyOrderRoutes.js';
import menuRoutes from './routes/menuRoutes.js';
import insightRoutes from './routes/insightRoutes.js';
import posRoutes from './routes/posRoutes.js'; // [NEW] POS Integration
import categoryRoutes from './routes/categoryRoutes.js';
import loyaltyRoutes from './routes/loyaltyRoutes.js'; // [NEW] Loyalty System
import variationRoutes from './routes/variationRoutes.js';
import { authMiddleware, checkLicense } from './middleware/authMiddleware.js';

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
    cors: {
        origin: "*",
        methods: ["GET", "POST", "PUT", "DELETE"]
    }
});

io.on('connection', (socket) => {
    console.log(`[Socket] New connection: ${socket.id}`);

    socket.on('join', (cafeId) => {
        if (cafeId) {
            socket.join(cafeId);
            console.log(`[Socket] ${socket.id} joined room: ${cafeId}`);
        }
    });

    socket.on('disconnect', () => {
        console.log(`[Socket] Disconnected: ${socket.id}`);
    });
});

app.set('io', io);

const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static('uploads'));

// Veritabanı Bağlantısı
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/cafe-management-system';

mongoose.connect(MONGODB_URI)
    .then(() => console.log('✅ MongoDB Bağlantısı Başarılı Reis!'))
    .catch((err) => console.error('❌ MongoDB Bağlantı Hatası:', err));

// Rotalar
app.use('/api/auth', authRoutes);
app.use('/api/products', authMiddleware, checkLicense, productRoutes);
app.use('/api/orders', orderRoutes); // orders genellikle public olabilir mi? Hayır, garson girer. Ancak masa QR menü varsa? Şimdilik authMiddleware ekleyelim.
app.use('/api/users', authMiddleware, checkLicense, userRoutes);
app.use('/api/reports', authMiddleware, checkLicense, reportRoutes);
app.use('/api/tables', authMiddleware, checkLicense, tableRoutes);
app.use('/api/cafes', authMiddleware, cafeRoutes); // verify-license is here, so NO checkLicense
app.use('/api/founder', authMiddleware, founderRoutes);
app.use('/api/expenses', authMiddleware, checkLicense, expenseRoutes);
app.use('/api/inventory', authMiddleware, checkLicense, inventoryRoutes);
app.use('/api/supply-orders', authMiddleware, checkLicense, supplyOrderRoutes);
app.use('/api/insights', authMiddleware, checkLicense, insightRoutes); // [NEW]
app.use('/api/pos', authMiddleware, checkLicense, posRoutes); // [NEW] POS Integration
app.use('/api/categories', authMiddleware, checkLicense, categoryRoutes);
app.use('/api/loyalty', authMiddleware, checkLicense, loyaltyRoutes); // [NEW]
app.use('/api/variations', authMiddleware, checkLicense, variationRoutes);
app.get('/debug-path', (req, res) => {
    res.json({
        staticPath,
        files: fs.readdirSync(staticPath),
        version: "v2-AUREX-REBRAND"
    });
});

app.use('/api/menu', menuRoutes); // Public route

// [NEW] Serve Static Files (Frontend)
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const staticPath = path.join(__dirname, '../public_html');

// Serve static files from the build directory
app.use(express.static(staticPath));

// [FIX] Server-side redirect for QR Codes to support HashRouter
// This prevents "Asset 404" issues with base: './' on deep paths
app.get('/menu/:tableId', (req, res) => {
    const tableId = req.params.tableId;
    res.redirect(`/#/menu/${tableId}`);
});

// Handle React routing, return all requests to React app
app.get('*', (req, res) => {
    // If request is for API, skip
    if (req.url.startsWith('/api')) return res.status(404).json({ message: 'API route not found' });

    // Otherwise serve index.html
    res.sendFile(path.join(staticPath, 'index.html'));
});

httpServer.listen(PORT, () => {
    console.log(`🚀 Server ${PORT} portunda uçuşa geçti!`);
});
