import express from 'express';
import SupplyOrder from '../models/SupplyOrder.js';
import Ingredient from '../models/Ingredient.js';
import Expense from '../models/Expense.js';

const router = express.Router();

// Sipariş Oluştur (Manager/Founder)
router.post('/', async (req, res) => {
    try {
        const { ingredientId, quantity, cost, description, supplier } = req.body;

        const order = new SupplyOrder({
            ingredient: ingredientId,
            quantity,
            cost,
            description,
            supplier,
            orderedBy: req.user.userId,
            cafe: req.user.cafeId
        });

        await order.save();
        res.status(201).json(order);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Siparişleri Listele
router.get('/', async (req, res) => {
    try {
        const { status } = req.query;
        const query = { cafe: req.user.cafeId };
        if (status) query.status = status;

        const orders = await SupplyOrder.find(query)
            .populate('ingredient', 'name unit')
            .populate('orderedBy', 'fullName')
            .sort({ createdAt: -1 });

        res.json(orders);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Siparişi Teslim Al (Cashier/Manager)
router.put('/:id/receive', async (req, res) => {
    try {
        const order = await SupplyOrder.findOne({ _id: req.params.id, cafe: req.user.cafeId });
        if (!order) return res.status(404).json({ message: 'Sipariş bulunamadı.' });

        if (order.status !== 'pending') {
            return res.status(400).json({ message: 'Bu sipariş zaten işlem görmüş.' });
        }

        // 1. Sipariş durumunu güncelle
        order.status = 'completed';
        order.receivedBy = req.user.userId;
        order.receivedAt = new Date();
        await order.save();

        // 2. Stok güncelle
        const ingredient = await Ingredient.findById(order.ingredient);
        if (ingredient) {
            ingredient.currentStock += order.quantity;
            await ingredient.save();
        }

        // 3. Gider oluştur
        const expense = new Expense({
            description: order.description || `${ingredient?.name || 'Hammadde'} Alımı (Sipariş)`,
            amount: order.cost,
            category: 'supplies',
            date: new Date(),
            cafe: req.user.cafeId
        });
        await expense.save();

        res.json({ message: 'Sipariş teslim alındı, stok ve gider işlendi.', order });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Siparişi İptal Et
router.put('/:id/cancel', async (req, res) => {
    try {
        const order = await SupplyOrder.findOne({ _id: req.params.id, cafe: req.user.cafeId });
        if (!order) return res.status(404).json({ message: 'Sipariş bulunamadı.' });

        if (order.status !== 'pending') {
            return res.status(400).json({ message: 'Sadece bekleyen siparişler iptal edilebilir.' });
        }

        order.status = 'cancelled';
        await order.save();
        res.json({ message: 'Sipariş iptal edildi.' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

export default router;
