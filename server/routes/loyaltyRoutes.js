import express from 'express';
import Customer from '../models/Customer.js';
import { checkRole } from '../middleware/authMiddleware.js';

const router = express.Router();

// Müşteri Sorgula (Telefon ile)
router.get('/:phone', async (req, res) => {
    try {
        const { phone } = req.params;
        const cafeId = req.user.cafeId;

        const customer = await Customer.findOne({ cafe: cafeId, phoneNumber: phone });
        if (!customer) {
            return res.status(404).json({ message: 'Müşteri bulunamadı.' });
        }
        res.json(customer);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Puan Kazan / Müşteri Oluştur
router.post('/earn', async (req, res) => {
    try {
        const { phoneNumber, fullName, amount, orderId } = req.body;
        const cafeId = req.user.cafeId;

        // Puan hesaplama mantığı (Örn: 100 TL = 10 Puan) frontend'den hesaplanıp 'amount' olarak gelir
        // Veya burada hesaplanabilir. Şimdilik direkt amount alıyoruz.

        let customer = await Customer.findOne({ cafe: cafeId, phoneNumber });

        if (!customer) {
            // Yeni müşteri
            customer = new Customer({
                phoneNumber,
                fullName: fullName || 'Misafir',
                cafe: cafeId,
                points: 0
            });
        }

        customer.points += Number(amount);
        customer.transactions.push({
            type: 'earn',
            amount: Number(amount),
            orderId: orderId || null
        });

        await customer.save();
        res.json({ message: 'Puan eklendi.', customer });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Puan Harca
router.post('/redeem', async (req, res) => {
    try {
        const { phoneNumber, amount, orderId } = req.body;
        const cafeId = req.user.cafeId;

        const customer = await Customer.findOne({ cafe: cafeId, phoneNumber });

        if (!customer) {
            return res.status(404).json({ message: 'Müşteri bulunamadı.' });
        }

        if (customer.points < amount) {
            return res.status(400).json({ message: 'Yetersiz puan.' });
        }

        customer.points -= Number(amount);
        customer.transactions.push({
            type: 'redeem',
            amount: Number(amount),
            orderId: orderId || null
        });

        await customer.save();
        res.json({ message: 'Puan kullanıldı.', customer });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Tüm Müşterileri Listele (Admin/Manager için)
router.get('/', checkRole(['admin', 'manager', 'cashier', 'waiter']), async (req, res) => {
    try {
        const cafeId = req.user.cafeId;
        const customers = await Customer.find({ cafe: cafeId }).sort({ points: -1 });
        res.json(customers);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

export default router;
