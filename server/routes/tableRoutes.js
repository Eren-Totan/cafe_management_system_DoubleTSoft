import express from 'express';
import Table from '../models/Table.js';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import Ingredient from '../models/Ingredient.js';
import Cafe from '../models/Cafe.js'; // [NEW] Cafe Import
import Customer from '../models/Customer.js'; // [NEW] Customer Import
import { checkRole } from '../middleware/authMiddleware.js';

const router = express.Router();

// Tüm masaları getir (Sadece kendi kafesi)
router.get('/', async (req, res) => {
    try {
        const tables = await Table.find({ cafe: req.user.cafeId })
            .sort({ name: 1 })
            .populate({
                path: 'currentOrder',
                populate: {
                    path: 'items.product'
                }
            });
        res.json(tables);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Yeni masa oluştur (Admin - Otomatik cafe atama)
router.post('/', checkRole(['admin', 'manager', 'founder']), async (req, res) => {
    try {
        const table = new Table({
            ...req.body,
            cafe: req.user.cafeId
        });
        await table.save();
        res.status(201).json(table);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

// Masayı Sil (Cafe kontrolü)
router.delete('/:id', checkRole(['admin', 'manager', 'founder']), async (req, res) => {
    try {
        const table = await Table.findOneAndDelete({ _id: req.params.id, cafe: req.user.cafeId });
        if (!table) return res.status(404).json({ message: 'Masa bulunamadı veya yetkiniz yok.' });
        res.json({ message: 'Masa silindi.' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Masaya Sipariş Ekle / Güncelle
router.post('/:id/order', async (req, res) => {
    try {
        const { items, cashier } = req.body;
        const tableId = req.params.id;

        // Masa kontrolü (Cafe'ye ait mi?)
        let table = await Table.findOne({ _id: tableId, cafe: req.user.cafeId });
        if (!table) return res.status(404).json({ message: 'Masa bulunamadı veya yetkiniz yok.' });

        let order;

        if (table.currentOrder) {
            // Mevcut siparişe ekleme yap
            order = await Order.findOne({ _id: table.currentOrder, cafe: req.user.cafeId });
            if (!order) return res.status(404).json({ message: 'Sipariş bulunamadı.' });

            // Yeni ürünleri mevcutlara ekle veya miktarını artır
            for (const newItem of items) {
                const existingItemIndex = order.items.findIndex(item => item.product.toString() === newItem.product);

                if (existingItemIndex > -1) {
                    order.items[existingItemIndex].quantity += newItem.quantity;
                } else {
                    order.items.push(newItem);
                }

                console.log(`[DEBUG] Processing item: ${newItem.product} Qty: ${newItem.quantity}`);

                // Atomic update
                await Product.findByIdAndUpdate(newItem.product, { $inc: { stock: -(newItem.quantity || 0) } });

                const product = await Product.findById(newItem.product);

                if (product) {
                    console.log(`[DEBUG] Product found: ${product.name}`);
                    if (product.recipe && product.recipe.length > 0) {
                        console.log(`[DEBUG] Recipe found with ${product.recipe.length} items`);
                        for (const recipeItem of product.recipe) {
                            if (recipeItem.ingredient) {
                                const deduction = Number(recipeItem.amount || 0) * Number(newItem.quantity || 0);
                                console.log(`[DEBUG] Deduction for Ing ${recipeItem.ingredient}: ${deduction}`);
                                await Ingredient.findByIdAndUpdate(
                                    recipeItem.ingredient,
                                    { $inc: { stock: -deduction } }
                                );
                            } else {
                                console.log(`[DEBUG] Recipe item missing ingredient ID`);
                            }
                        }
                    } else {
                        console.log(`[DEBUG] No recipe for this product`);
                    }
                } else {
                    console.log(`[DEBUG] Product NOT found or CafeID mismatch. CafeID: ${req.user.cafeId}`);
                }
            }

            // Toplam tutarı güncelle
            order.totalAmount = order.items.reduce((acc, item) => acc + (item.price * item.quantity), 0);
            await order.save();

        } else {
            // Yeni sipariş oluştur (Masa Aç)
            const totalAmount = items.reduce((acc, item) => acc + (item.price * item.quantity), 0);

            order = new Order({
                items,
                totalAmount,
                paymentMethod: 'cash',
                cashier,
                table: tableId,
                cafe: req.user.cafeId, // Cafe ID ekle
                status: 'active'
            });

            await order.save();

            // Stok düş
            for (const item of items) {
                // Atomic update
                await Product.findByIdAndUpdate(item.product, { $inc: { stock: -(item.quantity || 0) } });

                const product = await Product.findById(item.product);

                if (product && product.recipe && product.recipe.length > 0) {
                    for (const recipeItem of product.recipe) {
                        if (recipeItem.ingredient) {
                            await Ingredient.findByIdAndUpdate(
                                recipeItem.ingredient,
                                { $inc: { stock: -(Number(recipeItem.amount || 0) * Number(item.quantity || 0)) } }
                            );
                        }
                    }
                }
            }

            table.currentOrder = order._id;
            table.status = 'occupied';
            await table.save();
        }

        const io = req.app.get('io');
        io.to(req.user.cafeId).emit('kitchenUpdate'); // Mutfak ekranını güncelle
        io.to(req.user.cafeId).emit('tableUpdate', table); // Garson ekranlarını güncelle

        res.json({ table, order });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Mutfak: Ürünü Hazırla
router.post('/:id/order/ready', async (req, res) => {
    try {
        const { productId, quantity } = req.body;
        const table = await Table.findOne({ _id: req.params.id, cafe: req.user.cafeId });

        if (!table || !table.currentOrder) {
            return res.status(404).json({ message: 'Aktif sipariş bulunamadı.' });
        }

        const order = await Order.findOne({ _id: table.currentOrder });
        const item = order.items.find(i => i.product.toString() === productId);

        if (item) {
            // Hazırlanan miktarı artır (toplam miktarı geçemez)
            const newPrepared = Math.min(item.quantity, item.preparedQuantity + (quantity || 1));
            item.preparedQuantity = newPrepared;
            await order.save();

            const io = req.app.get('io');
            io.to(req.user.cafeId).emit('kitchenUpdate');
            io.to(req.user.cafeId).emit('tableUpdate', table);

            res.json(order);
        } else {
            res.status(404).json({ message: 'Ürün bulunamadı.' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});


// Siparişten Ürün Sil (İptal)
router.delete('/:id/order/items/:itemId', async (req, res) => {
    try {
        const table = await Table.findOne({ _id: req.params.id, cafe: req.user.cafeId });
        if (!table || !table.currentOrder) {
            return res.status(404).json({ message: 'Aktif sipariş bulunamadı.' });
        }

        const order = await Order.findOne({ _id: table.currentOrder });
        const itemIndex = order.items.findIndex(i => i._id.toString() === req.params.itemId);

        if (itemIndex === -1) {
            return res.status(404).json({ message: 'Ürün siparişte bulunamadı.' });
        }

        const item = order.items[itemIndex];

        // Stokları geri yükle
        // Stokları geri yükle
        // Atomic update
        await Product.findByIdAndUpdate(item.product, { $inc: { stock: item.quantity } });

        const product = await Product.findOne({ _id: item.product, cafe: req.user.cafeId });
        if (product && product.recipe && product.recipe.length > 0) {
            for (const recipeItem of product.recipe) {
                if (recipeItem.ingredient) {
                    await Ingredient.findByIdAndUpdate(
                        recipeItem.ingredient,
                        { $inc: { stock: ((recipeItem.amount || 0) * item.quantity) } }
                    );
                }
            }
        }

        // Ürünü sil
        order.items.splice(itemIndex, 1);

        // Toplam tutarı güncelle
        order.totalAmount = order.items.reduce((acc, i) => acc + (i.price * i.quantity), 0);
        await order.save();

        // Eğer sipariş boşaldıysa masayı boşa çıkar (Opsiyonel, belki kullanıcı boş masa kalsın ister)
        // Şimdilik boşaltmıyoruz, kullanıcı manuel kapatabilir.

        const io = req.app.get('io');
        io.to(req.user.cafeId).emit('tableUpdate', table);
        io.to(req.user.cafeId).emit('kitchenUpdate');

        res.json({ message: 'Ürün siparişten silindi.', order });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Parçalı Ödeme Al
router.post('/:id/pay-partial', async (req, res) => {
    try {
        const { itemsToPay, paymentMethod, receivedAmount, tipAmount } = req.body;
        // itemsToPay: [{ itemId: "...", quantity: 2 }] formatında gelmeli

        const table = await Table.findOne({ _id: req.params.id, cafe: req.user.cafeId });

        if (!table || !table.currentOrder) {
            return res.status(404).json({ message: 'Aktif sipariş bulunamadı.' });
        }

        const originalOrder = await Order.findOne({ _id: table.currentOrder });

        const selectedItems = [];
        const remainingItems = [];

        // Orijinal siparişin kopyası üzerinden gidelim ki state karışmasın
        // Ancak mongoose array üzerinde işlem yapmak için:

        let orderIsEmpty = true;

        for (const item of originalOrder.items) {
            const payRequest = itemsToPay.find(p => p.itemId === item._id.toString());

            if (payRequest) {
                const payQty = parseInt(payRequest.quantity);

                if (payQty > item.quantity) {
                    return res.status(400).json({ message: `Hata: ${item.name} için ödenmek istenen miktar (${payQty}) sipariştekinden (${item.quantity}) fazla olamaz.` });
                }

                // Ödenen kısım
                if (payQty > 0) {
                    const paidItem = {
                        ...item.toObject(),
                        quantity: payQty,
                        _id: undefined // Yeni ID oluşsun (opsiyonel, veya kopya) - Mongoose subdoc için yeni ID iyidir
                    };
                    selectedItems.push(paidItem);
                }

                // Kalan kısım
                const remainingQty = item.quantity - payQty;
                if (remainingQty > 0) {
                    item.quantity = remainingQty;
                    remainingItems.push(item);
                    orderIsEmpty = false;
                }
                // Eğer remainingQty 0 ise, bu ürün tamamen ödenmiştir, remainingItems'a eklenmez.
            } else {
                // Hiç ödenmiyor, tamamen kalıyor
                remainingItems.push(item);
                orderIsEmpty = false;
            }
        }

        if (selectedItems.length === 0) {
            return res.status(400).json({ message: 'Ödenecek ürün seçilmedi veya miktar 0 girildi.' });
        }

        const selectedTotal = selectedItems.reduce((acc, item) => acc + (item.price * item.quantity), 0);
        const tip = tipAmount ? parseFloat(tipAmount) : 0;

        // Yeni "Tamamlanmış" sipariş oluştur
        const partialOrder = new Order({
            items: selectedItems,
            totalAmount: selectedTotal,
            paymentMethod,
            tip,
            cashier: req.user.id,
            table: table._id,
            cafe: req.user.cafeId,
            status: 'completed'
        });

        // [NEW] Fiş Numarası Ata
        const cafe = await Cafe.findById(req.user.cafeId);
        if (cafe && cafe.invoiceSettings && cafe.invoiceSettings.enabled) {
            cafe.invoiceSettings.lastReceiptNumber += 1;
            partialOrder.receiptNumber = `${cafe.invoiceSettings.receiptPrefix}-${cafe.invoiceSettings.lastReceiptNumber}`;
            await cafe.save();
        }

        await partialOrder.save();

        // Orijinal siparişi güncelle
        originalOrder.items = remainingItems; // Bu doğrudan items arrayini set eder mi? Evet.
        originalOrder.totalAmount = remainingItems.reduce((acc, item) => acc + (item.price * item.quantity), 0);

        if (orderIsEmpty) {
            originalOrder.status = 'completed';
            table.currentOrder = null;
            table.status = 'empty';
        }

        await originalOrder.save();
        await table.save();

        const io = req.app.get('io');
        io.to(req.user.cafeId).emit('tableUpdate', table);

        // [NEW] Loyalty Integration
        const { loyaltyPhone, loyaltyName } = req.body;
        let loyaltyPointsEarned = 0;

        if (loyaltyPhone && cafe && cafe.loyaltyEnabled) {
            const pointsToEarn = Math.floor(selectedTotal * 0.05); // %5 Oran
            if (pointsToEarn > 0) {
                let customer = await Customer.findOne({ cafe: req.user.cafeId, phoneNumber: loyaltyPhone });
                if (!customer) {
                    customer = new Customer({
                        cafe: req.user.cafeId,
                        phoneNumber: loyaltyPhone,
                        fullName: loyaltyName || 'Misafir',
                        points: 0
                    });
                }
                customer.points += pointsToEarn;
                customer.transactions.push({
                    type: 'earn',
                    amount: pointsToEarn,
                    description: `Ödeme sonrası kazanım (Fiş: ${partialOrder.receiptNumber || 'N/A'})`
                });
                await customer.save();
                loyaltyPointsEarned = pointsToEarn;
            }
        }

        res.json({
            message: 'Parçalı ödeme alındı.',
            order: partialOrder,
            remainingOrder: originalOrder,
            tableStatus: table.status,
            tip,
            loyaltyPointsEarned
        });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Masa Detayı ve Siparişi Getir
router.get('/:id', async (req, res) => {
    try {
        const table = await Table.findOne({ _id: req.params.id, cafe: req.user.cafeId }).populate('currentOrder');
        if (!table) return res.status(404).json({ message: 'Masa bulunamadı.' });
        res.json(table);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Masayı Kapat (Ödeme Al)
router.post('/:id/close', async (req, res) => {
    try {
        // Garsonlar ödeme alamaz
        if (req.user.role === 'waiter') {
            return res.status(403).json({ message: 'Garsonlar ödeme alamaz!' });
        }

        const { paymentMethod, receivedAmount, tipAmount } = req.body;
        const table = await Table.findOne({ _id: req.params.id, cafe: req.user.cafeId });

        if (!table || !table.currentOrder) {
            return res.status(400).json({ message: 'Kapatılacak aktif bir masa siparişi yok.' });
        }

        const order = await Order.findOne({ _id: table.currentOrder, cafe: req.user.cafeId });

        // Bahşiş (Explicit)
        const tip = tipAmount ? parseFloat(tipAmount) : 0;

        order.status = 'completed';
        order.paymentMethod = paymentMethod;
        order.paymentMethod = paymentMethod;
        order.tip = tip;

        // [NEW] Fiş Numarası Ata
        const cafe = await Cafe.findById(req.user.cafeId);
        if (cafe && cafe.invoiceSettings && cafe.invoiceSettings.enabled) {
            cafe.invoiceSettings.lastReceiptNumber += 1;
            order.receiptNumber = `${cafe.invoiceSettings.receiptPrefix}-${cafe.invoiceSettings.lastReceiptNumber}`;
            await cafe.save();
        }

        await order.save();

        table.currentOrder = null;
        table.status = 'empty';
        await table.save();

        // [NEW] Loyalty Integration
        const { loyaltyPhone, loyaltyName } = req.body;
        let loyaltyPointsEarned = 0;

        if (loyaltyPhone && cafe && cafe.loyaltyEnabled) {
            // Calculate points based on total amount paid (grand total usually)
            // receivedAmount might be more than total, causing change. We should use order.totalAmount ideally, 
            // but receivedAmount is what they actually pay. 
            // Actually, points should be based on the BILL AMOUNT, not how much cash they handed over (which implies change).
            // However, let's use order.totalAmount strictly to be safe.
            const pointsToEarn = Math.floor(order.totalAmount * 0.05); // %5 Oran

            if (pointsToEarn > 0) {
                let customer = await Customer.findOne({ cafe: req.user.cafeId, phoneNumber: loyaltyPhone });
                if (!customer) {
                    customer = new Customer({
                        cafe: req.user.cafeId,
                        phoneNumber: loyaltyPhone,
                        fullName: loyaltyName || 'Misafir',
                        points: 0
                    });
                }
                customer.points += pointsToEarn;
                customer.transactions.push({
                    type: 'earn',
                    amount: pointsToEarn,
                    description: `Hesap ödemesi sonrası kazanım (Fiş: ${order.receiptNumber || 'N/A'})`
                });
                await customer.save();
                loyaltyPointsEarned = pointsToEarn;
            }
        }

        res.json({ message: 'Masa kapatıldı ve ödeme alındı.', order, tip, loyaltyPointsEarned });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Masayı Taşı
router.post('/:id/move', async (req, res) => {
    try {
        const { targetTableId } = req.body;
        const sourceTableId = req.params.id;

        // Masa kontrolü
        const sourceTable = await Table.findOne({ _id: sourceTableId, cafe: req.user.cafeId });
        const targetTable = await Table.findOne({ _id: targetTableId, cafe: req.user.cafeId });

        if (!sourceTable || !targetTable) {
            return res.status(404).json({ message: 'Masa bulunamadı.' });
        }

        if (!sourceTable.currentOrder) {
            return res.status(400).json({ message: 'Taşınacak masada aktif sipariş yok.' });
        }

        if (targetTable.status !== 'empty') {
            return res.status(400).json({ message: 'Hedef masa dolu. Lütfen birleştirme işlemini kullanın.' });
        }

        // Siparişi güncelle
        const order = await Order.findById(sourceTable.currentOrder);
        order.table = targetTableId;
        await order.save();

        // Masaları güncelle
        targetTable.currentOrder = sourceTable.currentOrder;
        targetTable.status = 'occupied';
        await targetTable.save();

        sourceTable.currentOrder = null;
        sourceTable.status = 'empty';
        await sourceTable.save();

        const io = req.app.get('io');
        io.to(req.user.cafeId).emit('tableUpdate', sourceTable);
        io.to(req.user.cafeId).emit('tableUpdate', targetTable);

        res.json({ message: 'Masa başarıyla taşındı.' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Masaları Birleştir
router.post('/:id/merge', async (req, res) => {
    try {
        const { targetTableId } = req.body;
        const sourceTableId = req.params.id;

        const sourceTable = await Table.findOne({ _id: sourceTableId, cafe: req.user.cafeId });
        const targetTable = await Table.findOne({ _id: targetTableId, cafe: req.user.cafeId });

        if (!sourceTable || !targetTable) {
            return res.status(404).json({ message: 'Masa bulunamadı.' });
        }

        if (!sourceTable.currentOrder || !targetTable.currentOrder) {
            return res.status(400).json({ message: 'Her iki masada da aktif sipariş olmalı.' });
        }

        const sourceOrder = await Order.findById(sourceTable.currentOrder);
        const targetOrder = await Order.findById(targetTable.currentOrder);

        // Ürünleri birleştir
        for (const sourceItem of sourceOrder.items) {
            const existingItemIndex = targetOrder.items.findIndex(
                item => item.product.toString() === sourceItem.product.toString()
            );

            if (existingItemIndex > -1) {
                targetOrder.items[existingItemIndex].quantity += sourceItem.quantity;
                // Hazırlanan miktarı da topla (opsiyonel, mutfak durumuna göre)
                targetOrder.items[existingItemIndex].preparedQuantity += sourceItem.preparedQuantity;
            } else {
                targetOrder.items.push(sourceItem);
            }
        }

        // Toplam tutarı güncelle
        targetOrder.totalAmount = targetOrder.items.reduce((acc, item) => acc + (item.price * item.quantity), 0);
        await targetOrder.save();

        // Eski siparişi sil (veya merged statüsüne çek)
        await Order.findByIdAndDelete(sourceOrder._id);

        // Kaynak masayı boşalt
        sourceTable.currentOrder = null;
        sourceTable.status = 'empty';
        await sourceTable.save();

        const io = req.app.get('io');
        io.to(req.user.cafeId).emit('tableUpdate', sourceTable);
        io.to(req.user.cafeId).emit('tableUpdate', targetTable);
        io.to(req.user.cafeId).emit('kitchenUpdate');

        res.json({ message: 'Masalar başarıyla birleştirildi.', targetOrder });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

export default router;
