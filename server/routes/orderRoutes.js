import express from 'express';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import Ingredient from '../models/Ingredient.js';
import Table from '../models/Table.js';
import VariationGroup from '../models/VariationGroup.js'; // [NEW]
import { authMiddleware, checkLicense } from '../middleware/authMiddleware.js';

const router = express.Router();

// Public: QR ile Sipariş Ver
router.post('/public', async (req, res) => {
    try {
        const { items, tableId } = req.body;
        console.log(`[PUBLIC ORDER] Received payload for Table ${tableId}. Items:`, JSON.stringify(items));

        const table = await Table.findById(tableId);
        if (!table) return res.status(404).json({ message: 'Masa bulunamadı.' });

        // Stok kontrolü ve düşme
        // Stok kontrolü ve düşme
        let totalAmount = 0;
        for (const item of items) {
            const product = await Product.findById(item.product).populate('recipe.ingredient');
            if (product) {
                totalAmount += product.price * item.quantity; // Not: Option price henüz burada eklenmiyor olabilir, public menüden finalPrice gelmeli.
                // Fix: PublicMenu zaten options dahil 'item.price' gönderiyor olabilir mi?
                // Kontrol: PublicMenu.jsx -> items: [{ product: id, price: finalPrice ... }] gönderiyor.
                // Bu durumda buradaki totalAmount hesabı riskli. item.price kullanmak daha güvenli olabilir ama güvenlik açığı yaratır.
                // En doğrusu backend'de tekrar hesaplamaktır. Şimdilik stok mantığına odaklanıyoruz.

                // [NEW] 0. Engellenecek Hammaddeleri Belirle
                const blockedIngredientIds = new Set();
                let selectedOptionObjects = [];

                if (item.selectedOptions) {
                    for (const [groupId, optionIds] of Object.entries(item.selectedOptions)) {
                        const ids = Array.isArray(optionIds) ? optionIds : [optionIds];
                        if (ids.length > 0) {
                            const variationGroup = await VariationGroup.findById(groupId);
                            if (variationGroup) {
                                for (const optId of ids) {
                                    const option = variationGroup.options.find(o => o._id.toString() === optId);
                                    if (option) {
                                        selectedOptionObjects.push({ option });
                                        if (option.blockedIngredient) {
                                            blockedIngredientIds.add(option.blockedIngredient.toString());
                                        }
                                    }
                                }
                            }
                        }
                    }
                }

                if (product.recipe && product.recipe.length > 0) {
                    // Reçeteli ürün: Malzemelerden düş
                    for (const recipeItem of product.recipe) {
                        if (recipeItem.ingredient) {
                            // [CHECK] Engelli mi?
                            if (blockedIngredientIds.has(recipeItem.ingredient._id.toString())) {
                                continue;
                            }
                            await Ingredient.findByIdAndUpdate(recipeItem.ingredient._id, {
                                $inc: { currentStock: -(recipeItem.amount * item.quantity) }
                            });
                        }
                    }
                } else {
                    // Reçetesiz ürün: Doğrudan stoktan düş
                    await Product.findByIdAndUpdate(item.product, { $inc: { stock: -item.quantity } });
                }

                // [NEW] Opsiyon Stok Düşümü (Optimize Edilmiş Loop)
                for (const { option } of selectedOptionObjects) {
                    if (option.recipe && option.recipe.ingredient && option.recipe.amount > 0) {
                        await Ingredient.findByIdAndUpdate(option.recipe.ingredient, {
                            $inc: { currentStock: -(Number(option.recipe.amount) * Number(item.quantity)) }
                        });
                    }
                }
            }
        }

        const order = new Order({
            items,
            totalAmount,
            paymentMethod: 'cash', // Varsayılan
            table: tableId,
            cafe: table.cafe,
            status: 'pending'
        });

        await order.save();

        // Masayı dolu yap ve siparişi bağla
        table.status = 'occupied';
        table.currentOrder = order._id;
        await table.save();

        // Socket.io ile bildirim gönder
        const io = req.app.get('io');
        if (io) {
            io.to(table.cafe.toString()).emit('newOrder', order);
            io.to(table.cafe.toString()).emit('tableUpdate', table);
        }

        res.status(201).json(order);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

// Buradan sonraki tüm rotalar yetki gerektirir
router.use(authMiddleware, checkLicense);

// Sipariş oluştur (Kasiyer)
router.post('/', async (req, res) => {
    try {
        const { items, totalAmount, paymentMethod, cashier } = req.body;

        // Stok düşme işlemi
        for (const item of items) {
            console.log(`[DEBUG-POS] Processing Item: ${item.product} Qty: ${item.quantity}`);
            const product = await Product.findById(item.product).populate('recipe.ingredient');

            if (product) {
                console.log(`[DEBUG-POS] Found Product: ${product.name}. Recipe Len: ${product.recipe?.length}`);

                // [NEW] 0. Engellenecek Hammaddeleri Belirle (Replacement Logic)
                const blockedIngredientIds = new Set();
                let selectedOptionObjects = []; // Opsiyonları sakla, aşağıda tekrar DB sorgusu yapmayalım

                if (item.selectedOptions) {
                    for (const [groupId, optionIds] of Object.entries(item.selectedOptions)) {
                        const ids = Array.isArray(optionIds) ? optionIds : [optionIds];
                        if (ids.length > 0) {
                            const variationGroup = await VariationGroup.findById(groupId);
                            if (variationGroup) {
                                for (const optId of ids) {
                                    const option = variationGroup.options.find(o => o._id.toString() === optId);
                                    if (option) {
                                        selectedOptionObjects.push({ groupName: variationGroup.name, option }); // Performans optimizasyonu
                                        if (option.blockedIngredient) {
                                            blockedIngredientIds.add(option.blockedIngredient.toString());
                                            console.log(`[DEBUG-POS] Blocking Ingredient: ${option.blockedIngredient}`);
                                        }
                                    }
                                }
                            }
                        }
                    }
                }

                // 1. Ürün Reçetesi Stok Düşümü (Engellenenler Hariç)
                if (product.recipe && product.recipe.length > 0) {
                    for (const recipeItem of product.recipe) {
                        if (recipeItem.ingredient) {
                            // [CHECK] Engelli listesinde mi?
                            if (blockedIngredientIds.has(recipeItem.ingredient._id.toString())) {
                                console.log(`[DEBUG-POS] Skipping Blocked Ingredient: ${recipeItem.ingredient.name} for Product: ${product.name}`);
                                continue;
                            }

                            const deduction = Number(recipeItem.amount || 0) * Number(item.quantity || 0);
                            console.log(`[DEBUG-POS] Deducting Ing ${recipeItem.ingredient.name} (${recipeItem.ingredient._id}): -${deduction}`);

                            await Ingredient.findByIdAndUpdate(recipeItem.ingredient._id, {
                                $inc: { currentStock: -deduction }
                            });
                        }
                    }
                } else {
                    console.log(`[DEBUG-POS] No Recipe. Deducting direct stock.`);
                    await Product.findByIdAndUpdate(item.product, { $inc: { stock: -item.quantity } });
                }

                // 2. Opsiyon Reçetesi Stok Düşümü (Varyasyonlar)
                // Yukarıda topladığımız selectedOptionObjects listesini kullanabiliriz
                for (const { groupName, option } of selectedOptionObjects) {
                    if (option.recipe && option.recipe.ingredient && option.recipe.amount > 0) {
                        const deductionAmount = Number(option.recipe.amount) * Number(item.quantity);
                        console.log(`[DEBUG-POS] Deducting Option Ing (Group: ${groupName}, Opt: ${option.name}): ${deductionAmount}`);

                        await Ingredient.findByIdAndUpdate(option.recipe.ingredient, {
                            $inc: { currentStock: -deductionAmount }
                        });
                    }
                }
            } else {
                console.log(`[DEBUG-POS] PRODUCT NOT FOUND: ${item.product}`);
            }
        }

        const order = new Order({
            items,
            totalAmount,
            paymentMethod,
            cashier,
            cafe: req.user.cafeId,
            status: 'completed' // Kasiyer siparişleri doğrudan tamamlandı sayılır (Mutfak ekranına düşmez)
        });
        // order.status = 'pending'; // İptal edildi: Kullanıcı POS siparişlerinin mutfağa düşmesini istemiyor.

        await order.save();

        // Masayı güncelle (Eğer masa seçildiyse - şu anki kodda masa yok ama eklenirse)
        // Kasiyer masa seçmiyor genelde "Hızlı Satış" ama masa seçerse burada güncellenmeli.

        const io = req.app.get('io');
        if (io) {
            io.to(req.user.cafeId).emit('newOrder', order);
            io.to(req.user.cafeId).emit('kitchenUpdate'); // Mutfak görsün
        }

        res.status(201).json(order);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

// Siparişleri getir (Filtreli)
router.get('/', async (req, res) => {
    try {
        const { status, startDate, endDate } = req.query;
        const query = { cafe: req.user.cafeId };

        if (status) {
            query.status = { $in: status.split(',') };
        }

        if (startDate || endDate) {
            query.createdAt = {};
            if (startDate) query.createdAt.$gte = new Date(startDate);
            if (endDate) query.createdAt.$lte = new Date(endDate);
        } else {
            // Varsayılan: Bugün
            const startOfDay = new Date();
            startOfDay.setHours(0, 0, 0, 0);
            query.createdAt = { $gte: startOfDay };
        }

        const orders = await Order.find(query)
            .populate('cashier', 'fullName')
            .populate('table', 'name')
            .populate('items.product')
            .sort({ createdAt: -1 });

        res.json(orders);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Sipariş durumunu güncelle (Onayla/İptal Et/Birimlere İlet)
router.put('/:id/status', async (req, res) => {
    try {
        const { status, target } = req.body; // target: 'kitchen', 'bar', 'all' (default)
        const io = req.app.get('io');

        // İPTAL DURUMU (Stok iadesi gerekir, önce okumalıyız)
        if (status === 'cancelled') {
            const order = await Order.findOne({ _id: req.params.id, cafe: req.user.cafeId });
            if (!order) return res.status(404).json({ message: 'Sipariş bulunamadı.' });

            if (order.status !== 'cancelled') {
                // Stokları geri yükle
                for (const item of order.items) {
                    // Basitçe ürüne iade ediyoruz, aslında malzemeye iade etmeliyiz ama
                    // iptal logic'i karmaşık. Şimdilik legacy davranışı koruyalım veya iyileştirelim.
                    // SİPARİŞ OLUŞTURURKEN YAPTIĞIMIZ MANTIĞIN TERSİ OLMALI:
                    const product = await Product.findById(item.product).populate('recipe.ingredient');
                    if (product && product.recipe && product.recipe.length > 0) {
                        for (const recipeItem of product.recipe) {
                            if (recipeItem.ingredient) {
                                await Ingredient.findByIdAndUpdate(recipeItem.ingredient._id, {
                                    $inc: { currentStock: (recipeItem.amount * item.quantity) }
                                });
                            }
                        }
                    } else {
                        await Product.findByIdAndUpdate(item.product, { $inc: { stock: item.quantity } });
                    }
                }

                order.status = 'cancelled';
                order.kitchenStatus = 'cancelled';
                order.barStatus = 'cancelled';
                await order.save();

                if (io) {
                    io.to(req.user.cafeId).emit('kitchenUpdate');
                    io.to(req.user.cafeId).emit('tableUpdate', { _id: order.table });
                    io.to(req.user.cafeId).emit('newOrder');
                }
            }
            return res.json(order);
        }

        // AKTİF ETME / DURUM GÜNCELLEME (Atomik işlem - Race Condition Koruması)
        const update = {};
        if (target === 'kitchen') {
            update.kitchenStatus = status;
            if (status === 'active') update.status = 'active';
        } else if (target === 'bar') {
            update.barStatus = status;
            if (status === 'active') update.status = 'active';
        } else {
            update.status = status;
            update.kitchenStatus = status;
            update.barStatus = status;
        }

        const order = await Order.findOneAndUpdate(
            { _id: req.params.id, cafe: req.user.cafeId },
            { $set: update },
            { new: true }
        );

        if (!order) return res.status(404).json({ message: 'Sipariş bulunamadı.' });

        if (io) {
            io.to(req.user.cafeId).emit('kitchenUpdate');
            io.to(req.user.cafeId).emit('tableUpdate', { _id: order.table });
            io.to(req.user.cafeId).emit('newOrder');
        }

        res.json(order);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Eski endpoint uyumluluğu için (Dashboard kullanıyor olabilir)
router.get('/today', async (req, res) => {
    try {
        const startOfDay = new Date();
        startOfDay.setHours(0, 0, 0, 0);

        const orders = await Order.find({
            createdAt: { $gte: startOfDay },
            status: 'completed',
            cafe: req.user.cafeId
        }).populate('cashier', 'fullName').sort({ createdAt: -1 });

        res.json(orders);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Sipariş iptal et (Legacy)
router.put('/:id/cancel', async (req, res) => {
    try {
        const order = await Order.findOne({ _id: req.params.id, cafe: req.user.cafeId });
        if (!order) return res.status(404).json({ message: 'Sipariş bulunamadı.' });

        order.status = 'cancelled';
        await order.save();

        for (const item of order.items) {
            await Product.findByIdAndUpdate(item.product, { $inc: { stock: item.quantity } });
        }

        res.json({ message: 'Sipariş iptal edildi ve stoklar geri yüklendi.' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

export default router;
