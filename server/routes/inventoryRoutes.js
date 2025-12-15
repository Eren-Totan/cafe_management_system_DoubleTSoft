import express from 'express';
import Ingredient from '../models/Ingredient.js';
import Expense from '../models/Expense.js';
import InventoryService from '../services/InventoryService.js';

const router = express.Router();

// Tüm hammaddeleri getir
router.get('/', async (req, res) => {
    try {
        const ingredients = await Ingredient.find({ cafe: req.user.cafeId }).sort({ name: 1 });
        res.json(ingredients);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Yeni hammadde ekle
router.post('/', async (req, res) => {
    try {
        const { name, unit, costPerUnit, threshold, currentStock } = req.body;
        const ingredient = new Ingredient({
            name,
            unit,
            currentStock: Number(currentStock) || 0,
            costPerUnit: Number(costPerUnit) || 0,
            threshold: Number(threshold) || 0,
            cafe: req.user.cafeId
        });
        await ingredient.save();
        res.status(201).json(ingredient);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

// Stok Satın Al (Gider Oluştur + Stok Artır)
router.post('/:id/purchase', async (req, res) => {
    try {
        const { quantity, cost, description } = req.body;
        const ingredient = await Ingredient.findOne({ _id: req.params.id, cafe: req.user.cafeId });

        if (!ingredient) return res.status(404).json({ message: 'Hammadde bulunamadı.' });

        // Stok güncelle (currentStock)
        ingredient.currentStock += Number(quantity);

        // Basit maliyet güncelleme: Son alış fiyatını güncelle
        if (quantity > 0 && cost > 0) {
            ingredient.costPerUnit = Number(cost) / Number(quantity);
        }

        await ingredient.save();

        // Gider kaydı oluştur
        const expense = new Expense({
            description: description || `${ingredient.name} Satın Alımı (${quantity} ${ingredient.unit})`,
            amount: Number(cost),
            category: 'supplies',
            cafe: req.user.cafeId
        });
        await expense.save();

        res.json({ ingredient, expense });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// [NEW] Sipariş Stok İşleme (Transaction)
// Genellikle Order servisi tarafından çağrılır ama test için public endpoint açık tutuyoruz
router.post('/process-order/:id', async (req, res) => {
    try {
        const result = await InventoryService.processOrderInventory(req.params.id);
        res.json(result);
    } catch (error) {
        // InventoryService 400 veya 404 gibi kodlar fırlatabilir, burada yakalıyoruz
        const statusCode = error.statusCode || 500;
        res.status(statusCode).json({ message: error.message });
    }
});

// [NEW] Ziyan Raporla (Wastage)
router.post('/wastage', async (req, res) => {
    try {
        const { ingredientId, amount, reason } = req.body;
        const wastedItem = await InventoryService.reportWastage(req.user.cafeId, ingredientId, amount, reason);
        res.json(wastedItem);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Stok Düş (Manuel/Basit) - Eski metodun güncellenmiş hali
router.post('/:id/consume', async (req, res) => {
    try {
        const { quantity } = req.body;
        const ingredient = await Ingredient.findOne({ _id: req.params.id, cafe: req.user.cafeId });

        if (!ingredient) return res.status(404).json({ message: 'Hammadde bulunamadı.' });

        ingredient.currentStock -= Number(quantity);
        await ingredient.save();

        res.json(ingredient);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Hammadde Sil
router.delete('/:id', async (req, res) => {
    try {
        await Ingredient.findOneAndDelete({ _id: req.params.id, cafe: req.user.cafeId });
        res.json({ message: 'Hammadde silindi.' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

export default router;
