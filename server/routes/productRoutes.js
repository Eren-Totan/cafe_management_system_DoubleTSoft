import express from 'express';
import Product from '../models/Product.js';

import { upload } from '../middleware/uploadMiddleware.js';
import { checkRole } from '../middleware/authMiddleware.js';

const router = express.Router();

// Tüm ürünleri getir (Sadece kendi kafesi)
router.get('/', async (req, res) => {
    try {
        const cafeId = req.user.cafeId;
        let products = await Product.find({ cafe: cafeId })
            .populate('recipe.ingredient')
            .populate('variationGroups')
            .lean();

        // Stok Durumunu Hesapla (Dinamik)
        products = products.map(product => {
            if (product.recipe && product.recipe.length > 0) {
                let maxProducible = Infinity;

                product.recipe.forEach(item => {
                    const ingredient = item.ingredient;
                    if (ingredient && item.amount > 0) {
                        const possible = Math.floor(ingredient.currentStock / item.amount);
                        if (possible < maxProducible) {
                            maxProducible = possible;
                        }
                    } else if (!ingredient) {
                        maxProducible = 0;
                    }
                });

                if (maxProducible === Infinity) maxProducible = 0;
                product.stock = maxProducible;
            }
            return product;
        });

        products.sort((a, b) => a.name.localeCompare(b.name));
        res.json(products);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Yeni ürün ekle
router.post('/', checkRole(['admin', 'manager', 'founder']), upload.single('image'), async (req, res) => {
    try {
        const productData = {
            ...req.body,
            cafe: req.user.cafeId
        };

        if (req.body.recipe) {
            try {
                productData.recipe = JSON.parse(req.body.recipe);
            } catch (e) {
                // If it's already an object (rare in multipart but possible via some clients), ignore
            }
        }

        if (req.body.variationGroups) {
            try {
                productData.variationGroups = JSON.parse(req.body.variationGroups);
            } catch (e) { }
        }

        if (req.file) {
            productData.image = `/uploads/${req.file.filename}`;
        }

        const product = new Product(productData);
        await product.save();
        res.status(201).json(product);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

// Ürün güncelle
router.patch('/:id', checkRole(['admin', 'manager', 'founder']), upload.single('image'), async (req, res) => {
    try {
        const updateData = { ...req.body };

        if (req.body.recipe) {
            try {
                updateData.recipe = JSON.parse(req.body.recipe);
            } catch (e) { }
        }

        if (req.body.variationGroups) {
            try {
                updateData.variationGroups = JSON.parse(req.body.variationGroups);
            } catch (e) { }
        }

        if (req.file) {
            updateData.image = `/uploads/${req.file.filename}`;
        }

        const product = await Product.findOneAndUpdate(
            { _id: req.params.id, cafe: req.user.cafeId },
            updateData,
            { new: true }
        );
        if (!product) return res.status(404).json({ message: 'Ürün bulunamadı veya yetkiniz yok.' });
        res.json(product);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

// Ürün sil
router.delete('/:id', checkRole(['admin', 'manager', 'founder']), async (req, res) => {
    try {
        const product = await Product.findOneAndDelete({ _id: req.params.id, cafe: req.user.cafeId });
        if (!product) return res.status(404).json({ message: 'Ürün bulunamadı veya yetkiniz yok.' });
        res.json({ message: 'Ürün silindi.' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

export default router;
