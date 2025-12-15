import express from 'express';
import Order from '../models/Order.js';
import Expense from '../models/Expense.js';
import ZReport from '../models/ZReport.js';
import mongoose from 'mongoose';

const router = express.Router();

// Günlük İstatistikleri Getir (Dashboard için)
router.get('/stats', async (req, res) => {
    try {
        const startOfDay = new Date();
        startOfDay.setHours(0, 0, 0, 0);

        const orders = await Order.find({
            createdAt: { $gte: startOfDay },
            status: 'completed',
            cafe: req.user.cafeId // Sadece kendi kafesi
        });

        const expenses = await Expense.find({
            date: { $gte: startOfDay },
            cafe: req.user.cafeId
        });

        const totalSales = orders.reduce((acc, order) => acc + Number(order.totalAmount || 0), 0);
        const totalExpenses = expenses.reduce((acc, expense) => acc + Number(expense.amount || 0), 0);
        const netProfit = totalSales - totalExpenses;

        const orderCount = orders.length;
        const cashSales = orders.filter(o => o.paymentMethod === 'cash').reduce((acc, o) => acc + o.totalAmount, 0);
        const creditCardSales = orders.filter(o => o.paymentMethod === 'credit_card').reduce((acc, o) => acc + o.totalAmount, 0);

        res.json({
            totalSales,
            totalExpenses,
            netProfit,
            orderCount,
            cashSales,
            creditCardSales
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Z Raporu Al
router.post('/z-report', async (req, res) => {
    try {
        const { generatedBy, type = 'daily' } = req.body;
        const now = new Date();
        const startTime = new Date(now);
        startTime.setHours(0, 0, 0, 0); // Default to today 00:00

        if (type === 'monthly') {
            startTime.setDate(1); // 1st day of month
        } else if (type === 'yearly') {
            startTime.setMonth(0, 1); // 1st Jan
        }
        // If daily, it's already set to start of today

        const orders = await Order.find({
            createdAt: { $gte: startTime, $lte: now },
            status: 'completed',
            cafe: req.user.cafeId
        });

        const totalSales = orders.reduce((acc, order) => acc + order.totalAmount, 0);
        const cashSales = orders.filter(o => o.paymentMethod === 'cash').reduce((acc, o) => acc + o.totalAmount, 0);
        const creditCardSales = orders.filter(o => o.paymentMethod === 'credit_card').reduce((acc, o) => acc + o.totalAmount, 0);

        // [NEW] Calculate Product Breakdown
        const productStats = {};
        orders.forEach(order => {
            order.items.forEach(item => {
                // item.name should prevent issues if product is deleted
                const name = item.name || 'Bilinmeyen Ürün';
                if (!productStats[name]) {
                    productStats[name] = { quantity: 0, revenue: 0 };
                }
                const quantity = Number(item.quantity || 0);
                const price = Number(item.price || 0);
                productStats[name].quantity += quantity;
                productStats[name].revenue += (quantity * price);
            });
        });

        const productBreakdown = Object.entries(productStats).map(([name, stat]) => ({
            name,
            quantity: stat.quantity,
            revenue: stat.revenue
        })).sort((a, b) => b.revenue - a.revenue); // Sort by revenue desc

        const zReport = new ZReport({
            totalSales,
            cashSales,
            creditCardSales,
            totalOrders: orders.length,
            generatedBy,
            cafe: req.user.cafeId,
            period: type,
            startTime,
            endTime: now,
            productBreakdown // Add to report
        });

        await zReport.save();
        res.status(201).json(zReport);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Z Raporlarını Listele
router.get('/z-reports', async (req, res) => {
    try {
        const reports = await ZReport.find({ cafe: req.user.cafeId })
            .populate('generatedBy', 'fullName')
            .sort({ createdAt: -1 }); // En yeniden eskiye
        res.json(reports);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});
// Yardımcı fonksiyon: Tarih filtresi oluştur
const getDateFilter = (req) => {
    const { startDate, endDate } = req.query;
    const filter = {
        cafe: new mongoose.Types.ObjectId(req.user.cafeId), // Cast to ObjectId
        status: 'completed',
        isTipDistributed: { $ne: true } // Sadece dağıtılmamış bahşişleri getir
    };

    if (startDate && endDate) {
        filter.createdAt = {
            $gte: new Date(startDate),
            $lte: new Date(endDate)
        };
    } else {
        // Varsayılan: Son 30 gün
        const start = new Date();
        start.setDate(start.getDate() - 30);
        filter.createdAt = { $gte: start };
    }
    return filter;
};

// Kategori Bazlı Satışlar
router.get('/category-sales', async (req, res) => {
    try {
        const filter = getDateFilter(req);
        // MongoDB Aggregation Pipeline
        const stats = await Order.aggregate([
            { $match: filter },
            { $unwind: '$items' },
            // Ürün detaylarını çekmek için lookup (Eğer kategoriyi item içinde tutmuyorsak)
            // Ancak Order modelinde item.name var ama category yok. Product modelinden çekmeliyiz.
            {
                $lookup: {
                    from: 'products',
                    localField: 'items.product',
                    foreignField: '_id',
                    as: 'productDetails'
                }
            },
            { $unwind: '$productDetails' },
            {
                $group: {
                    _id: '$productDetails.category',
                    totalSales: { $sum: { $multiply: ['$items.quantity', '$items.price'] } },
                    count: { $sum: '$items.quantity' }
                }
            },
            { $sort: { totalSales: -1 } }
        ]);

        res.json(stats);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Aylık Özet (Z Raporu Sayfası İçin)
router.get('/monthly-summary', async (req, res) => {
    try {
        const startOfMonth = new Date();
        startOfMonth.setDate(1);
        startOfMonth.setHours(0, 0, 0, 0);

        const endOfMonth = new Date(); // now

        const orders = await Order.find({
            createdAt: { $gte: startOfMonth, $lte: endOfMonth },
            status: 'completed',
            cafe: req.user.cafeId
        });

        const expenses = await Expense.find({
            date: { $gte: startOfMonth, $lte: endOfMonth },
            cafe: req.user.cafeId
        });

        const totalSales = orders.reduce((acc, order) => acc + Number(order.totalAmount || 0), 0);
        const totalExpenses = expenses.reduce((acc, expense) => acc + Number(expense.amount || 0), 0);
        const netProfit = totalSales - totalExpenses;

        res.json({
            totalSales,
            totalExpenses,
            netProfit
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// En Çok Satan Ürünler
router.get('/best-sellers', async (req, res) => {
    try {
        const filter = getDateFilter(req);
        const stats = await Order.aggregate([
            { $match: filter },
            { $unwind: '$items' },
            {
                $group: {
                    _id: '$items.name',
                    totalQuantity: { $sum: '$items.quantity' },
                    totalRevenue: { $sum: { $multiply: ['$items.quantity', '$items.price'] } }
                }
            },
            { $sort: { totalQuantity: -1 } },
            { $limit: 10 }
        ]);
        res.json(stats);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Saatlik Yoğunluk Haritası
router.get('/hourly-heatmap', async (req, res) => {
    try {
        const filter = getDateFilter(req);
        // MongoDB timezone sorunu yaşamamak için basitçe saat bilgisini alacağız
        const stats = await Order.aggregate([
            { $match: filter },
            {
                $project: {
                    hour: { $hour: { date: '$createdAt', timezone: 'Europe/Istanbul' } }, // Türkiye saati
                    totalAmount: 1
                }
            },
            {
                $group: {
                    _id: '$hour',
                    orderCount: { $sum: 1 },
                    totalRevenue: { $sum: '$totalAmount' }
                }
            },
            { $sort: { _id: 1 } }
        ]);
        res.json(stats);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Bahşiş Toplamını Getir
router.get('/tips', async (req, res) => {
    try {
        console.log(`[DEBUG] GET /tips called by User: ${req.user.username} (${req.user.role}), Cafe: ${req.user.cafeId}`);
        const filter = getDateFilter(req);

        const result = await Order.aggregate([
            { $match: filter },
            {
                $group: {
                    _id: null,
                    totalTips: { $sum: '$tip' }
                }
            }
        ]);
        console.log(`[DEBUG] Tips Aggregation - Filter:`, JSON.stringify(filter));
        console.log(`[DEBUG] Tips Result:`, result);

        const totalTips = result.length > 0 ? result[0].totalTips : 0;
        res.json({ totalTips });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Bahşişleri Dağıt
router.post('/tips/distribute', async (req, res) => {
    try {
        // Sadece admin/founder yapabilir
        if (!['admin', 'founder', 'manager'].includes(req.user.role)) {
            return res.status(403).json({ message: 'Yetkisiz işlem!' });
        }

        const cafeId = new mongoose.Types.ObjectId(req.user.cafeId);

        // 1. Dağıtılmamış bahşişleri bul
        const result = await Order.aggregate([
            {
                $match: {
                    cafe: cafeId,
                    status: 'completed',
                    isTipDistributed: { $ne: true },
                    tip: { $gt: 0 }
                }
            },
            {
                $group: {
                    _id: null,
                    totalTips: { $sum: '$tip' },
                    orderIds: { $push: '$_id' }
                }
            }
        ]);

        if (result.length === 0 || result[0].totalTips === 0) {
            return res.status(400).json({ message: 'Dağıtılacak birikmiş bahşiş yok.' });
        }

        const { totalTips, orderIds } = result[0];

        // 2. Personeli bul (Founder hariç)
        const users = await mongoose.connection.db.collection('users').find({
            cafe: cafeId,
            role: { $ne: 'founder' } // Founder bahşiş almaz
        }).toArray();

        if (users.length === 0) {
            return res.status(400).json({ message: 'Bahşiş dağıtılacak personel bulunamadı.' });
        }

        const sharePerPerson = totalTips / users.length;

        // 3. Gider Kaydı Oluştur (Expense modelini import etmemiz lazım, şimdilik db collection kullanıyorum hızlıca)
        await mongoose.connection.db.collection('expenses').insertOne({
            cafe: cafeId,
            description: `Personel Bahşiş Dağıtımı (${users.length} Kişi)`,
            amount: totalTips,
            category: 'salary', // Maaş/Bonus kategorisi
            date: new Date(),
            createdAt: new Date(),
            updatedAt: new Date()
        });

        // 4. Siparişleri "Dağıtıldı" olarak işaretle
        await Order.updateMany(
            { _id: { $in: orderIds } },
            { $set: { isTipDistributed: true } }
        );

        res.json({
            message: 'Bahşişler başarıyla dağıtıldı.',
            totalTips,
            userCount: users.length,
            sharePerPerson
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: error.message });
    }
});

export default router;
