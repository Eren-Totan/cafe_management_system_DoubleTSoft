import express from 'express';
import Expense from '../models/Expense.js';

const router = express.Router();

// Gider Ekle
router.post('/', async (req, res) => {
    try {
        const { description, amount, category, frequency, date } = req.body;

        const expense = new Expense({
            description,
            amount,
            category,
            frequency: frequency || 'onetime',
            date: date || Date.now(),
            cafe: req.user.cafeId
        });

        await expense.save();
        res.status(201).json(expense);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Giderleri Getir (Tarih filtresi opsiyonel)
router.get('/', async (req, res) => {
    try {
        const { startDate, endDate } = req.query;
        const query = { cafe: req.user.cafeId };

        if (startDate || endDate) {
            query.date = {};
            if (startDate) query.date.$gte = new Date(startDate);
            if (endDate) query.date.$lte = new Date(endDate);
        }

        const expenses = await Expense.find(query).sort({ date: -1 });
        res.json(expenses);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Gider Sil
router.delete('/:id', async (req, res) => {
    try {
        const expense = await Expense.findOneAndDelete({ _id: req.params.id, cafe: req.user.cafeId });
        if (!expense) return res.status(404).json({ message: 'Gider bulunamadı.' });
        res.json({ message: 'Gider silindi.' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

export default router;
