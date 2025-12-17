import express from 'express';
import Product from '../models/Product.js';
import Table from '../models/Table.js';
import Category from '../models/Category.js';

const router = express.Router();

// GET /api/menu/:tableId
// Public endpoint to fetch menu
router.get('/:tableId', async (req, res) => {
    try {
        const { tableId } = req.params;

        // 1. Masayı bul ve hangi kafeye ait olduğunu öğren
        const table = await Table.findById(tableId);
        if (!table) {
            return res.status(404).json({ message: 'Masa bulunamadı.' });
        }

        // 2. Sadece o kafeye ait ürünleri getir ve reçete detaylarını doldur
        let products = await Product.find({ cafe: table.cafe })
            .populate('recipe.ingredient')
            .populate('variationGroups') // [NEW]
            .sort({ category: 1, name: 1 })
            .lean(); // Use lean() for better performance and modifiable objects

        // 3. Stok Durumunu Hesapla (Dinamik)
        products = products.map(product => {
            if (product.recipe && product.recipe.length > 0) {
                // Reçeteli ürünler için, tüm malzemelerin yettiği kadarını hesapla
                let maxProducible = Infinity;

                product.recipe.forEach(item => {
                    const ingredient = item.ingredient;
                    if (ingredient && item.amount > 0) {
                        const possible = Math.floor(ingredient.currentStock / item.amount);
                        if (possible < maxProducible) {
                            maxProducible = possible;
                        }
                    } else if (!ingredient) {
                        // Eğer hammadde silinmişse veya bulunamazsa stok 0 sayılmalı
                        maxProducible = 0;
                    }
                });

                // Eğersonsuz kaldıysa (hiç geçerli hammadde yoksa) 0 yap
                if (maxProducible === Infinity) maxProducible = 0;

                // Ürünün kendi stoğunu (varsa) güncelle
                product.stock = maxProducible;
            }
            // Reçetesi yoksa manuel `stock` değeri geçerli kalır.
            return product;
        });

        // Group products by category
        const menu = products.reduce((acc, product) => {
            const category = product.category || 'Diğer';
            if (!acc[category]) {
                acc[category] = [];
            }
            acc[category].push(product);
            return acc;
        }, {});

        // [NEW] Fetch all categories for this cafe to send to frontend
        const categories = await Category.find({ cafe: table.cafe }).sort({ level: 1, order: 1, name: 1 });

        res.json({
            tableId,
            tableName: table.name,
            cafeId: table.cafe,
            menu, // Mevcut yapıyı koru (gerekirse)
            products, // Frontend'de istediğimiz gibi filtrelemek için ham liste
            categories // [NEW] Send categories directly here
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

export default router;
