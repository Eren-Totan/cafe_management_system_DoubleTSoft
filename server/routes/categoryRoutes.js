import express from 'express';
import Category from '../models/Category.js';
import Product from '../models/Product.js';

import { checkRole } from '../middleware/authMiddleware.js';

const router = express.Router();

// GET All Categories for Cafe
router.get('/', async (req, res) => {
    try {
        const categories = await Category.find({ cafe: req.user.cafeId }).sort({ level: 1, order: 1, name: 1 });
        res.json(categories);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// CREATE Category
router.post('/', checkRole(['admin', 'manager', 'founder']), async (req, res) => {
    try {
        const { name, parentId, level, order } = req.body;

        const category = new Category({
            name,
            cafe: req.user.cafeId,
            parent: parentId || null,
            level: level || 0,
            order: order || 0
        });

        await category.save();
        res.status(201).json(category);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// UPDATE Category
router.put('/:id', checkRole(['admin', 'manager', 'founder']), async (req, res) => {
    try {
        const { name, parentId, order } = req.body;
        const category = await Category.findOneAndUpdate(
            { _id: req.params.id, cafe: req.user.cafeId },
            { name, parent: parentId || null, order },
            { new: true }
        );
        res.json(category);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// DELETE Category
router.delete('/:id', checkRole(['admin', 'manager', 'founder']), async (req, res) => {
    try {
        // Alt kategorisi var mı kontrol et
        const hasChildren = await Category.findOne({ parent: req.params.id });
        if (hasChildren) {
            return res.status(400).json({ message: 'Bu kategorinin alt kategorileri var, önce onları silmelisin.' });
        }

        // Ürünü var mı kontrol et
        const hasProducts = await Product.findOne({ categoryId: req.params.id });
        if (hasProducts) {
            return res.status(400).json({ message: 'Bu kategoriye bağlı ürünler var, silemezsin.' });
        }

        await Category.findOneAndDelete({ _id: req.params.id, cafe: req.user.cafeId });
        res.json({ message: 'Kategori silindi.' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

export default router;
