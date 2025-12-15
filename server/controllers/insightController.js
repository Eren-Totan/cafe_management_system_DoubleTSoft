import Order from '../models/Order.js';
import Product from '../models/Product.js';

export const getInsights = async (req, res) => {
    try {
        const cafeId = req.user.cafeId; // [SECURE] Enforce cafe isolation
        const today = new Date();
        const thirtyDaysAgo = new Date(today.setDate(today.getDate() - 30));

        // 1. Time Analysis: Find quiet hours (Happy Hour candidates)
        const hourlyOrders = await Order.aggregate([
            { $match: { cafe: cafeId, createdAt: { $gte: thirtyDaysAgo } } }, // [SECURE]
            {
                $project: {
                    hour: { $hour: "$createdAt" },
                    dayOfWeek: { $dayOfWeek: "$createdAt" } // 1=Sun, 2=Mon...
                }
            },
            {
                $group: {
                    _id: { hour: "$hour", day: "$dayOfWeek" },
                    count: { $sum: 1 }
                }
            },
            { $sort: { count: 1 } }
        ]);

        const activeHours = hourlyOrders.filter(h => h._id.hour >= 12 && h._id.hour <= 20);
        const quietest = activeHours.length > 0 ? activeHours[0] : null;
        const days = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];

        const timeInsight = quietest ? {
            type: 'time',
            title: 'Happy Hour Fırsatı',
            message: `${days[quietest._id.day - 1]} günleri saat ${quietest._id.hour}:00 - ${quietest._id.hour + 1}:00 arası siparişler çok düşük. Bu saatte %20 indirim veya "1 Alana 1 Bedava" kampanyası yapabilirsin.`,
            icon: 'clock'
        } : null;

        // 2. Performance Analysis: Dead Stock
        const allProducts = await Product.find({ cafe: cafeId }); // [SECURE]

        const soldProducts = await Order.aggregate([
            { $match: { cafe: cafeId, createdAt: { $gte: thirtyDaysAgo } } }, // [SECURE]
            { $unwind: "$items" },
            { $group: { _id: "$items.product" } }
        ]);

        const soldProductIds = soldProducts.map(p => p._id.toString());
        const deadStock = allProducts.filter(p => !soldProductIds.includes(p._id.toString()));

        const stockInsight = deadStock.length > 0 ? {
            type: 'stock',
            title: 'Ölü Stok Uyarısı',
            message: `${deadStock.length} ürün son 30 gündür hiç satılmadı. (Örn: ${deadStock[0].name}). Menüden kaldırmayı veya öne çıkarmayı düşün.`,
            icon: 'alert'
        } : null;

        // 3. Association Analysis: Popular Pairing
        const popularProductAgg = await Order.aggregate([
            { $match: { cafe: cafeId, createdAt: { $gte: thirtyDaysAgo } } }, // [SECURE]
            { $unwind: "$items" },
            { $group: { _id: "$items.product", count: { $sum: "$items.quantity" } } },
            { $sort: { count: -1 } },
            { $limit: 1 }
        ]);

        let pairingInsight = null;
        if (popularProductAgg.length > 0) {
            const topProductId = popularProductAgg[0]._id;
            const topProduct = allProducts.find(p => p._id.toString() === topProductId.toString());

            if (topProduct) {
                const ordersWithTopProduct = await Order.find({
                    cafe: cafeId, // [SECURE]
                    createdAt: { $gte: thirtyDaysAgo },
                    "items.product": topProductId
                }).select('items');

                const pairCounts = {};
                ordersWithTopProduct.forEach(order => {
                    order.items.forEach(item => {
                        if (item.product.toString() !== topProductId.toString()) {
                            pairCounts[item.product] = (pairCounts[item.product] || 0) + 1;
                        }
                    });
                });

                let maxPairId = null;
                let maxPairCount = 0;
                for (const [pid, count] of Object.entries(pairCounts)) {
                    if (count > maxPairCount) {
                        maxPairCount = count;
                        maxPairId = pid;
                    }
                }

                if (maxPairId) {
                    const pairProduct = allProducts.find(p => p._id.toString() === maxPairId);
                    if (pairProduct) {
                        pairingInsight = {
                            type: 'pairing',
                            title: 'Popüler İkili',
                            message: `${topProduct.name} alan müşteriler sıklıkla ${pairProduct.name} de alıyor. Bu ikiliyi menüde "Fırsat Menüsü" olarak sunabilirsin.`,
                            icon: 'trend'
                        };
                    }
                }
            }
        }

        // 4. Staff Performance
        const staffPerformance = await Order.aggregate([
            { $match: { cafe: cafeId, createdAt: { $gte: thirtyDaysAgo }, status: 'completed' } }, // [SECURE]
            {
                $group: {
                    _id: "$cashier",
                    totalSales: { $sum: "$totalAmount" },
                    totalOrders: { $sum: 1 }
                }
            },
            { $sort: { totalSales: -1 } },
            { $limit: 1 },
            {
                $lookup: {
                    from: "users",
                    localField: "_id",
                    foreignField: "_id",
                    as: "user"
                }
            },
            { $unwind: "$user" }
        ]);

        const staffInsight = staffPerformance.length > 0 ? {
            type: 'staff',
            title: 'Ayın Elemanı',
            message: `Bu ayın satış yıldızı **${staffPerformance[0].user.fullName}**! Toplam **${staffPerformance[0].totalSales.toFixed(2)} ₺** ciro yaptı. Onu tebrik etmeyi veya bonus vermeyi düşünebilirsin.`,
            icon: 'star'
        } : null;

        // 5. Revenue Forecast
        const tomorrow = new Date();
        tomorrow.setDate(today.getDate() + 1);
        const dayOfWeek = tomorrow.getDay() + 1;

        const avgSalesForDay = await Order.aggregate([
            { $match: { cafe: cafeId, createdAt: { $gte: thirtyDaysAgo }, status: 'completed' } }, // [SECURE]
            {
                $project: {
                    dayOfWeek: { $dayOfWeek: "$createdAt" },
                    totalAmount: 1,
                    date: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } }
                }
            },
            { $match: { dayOfWeek: dayOfWeek } },
            {
                $group: {
                    _id: "$date",
                    dailyTotal: { $sum: "$totalAmount" }
                }
            },
            {
                $group: {
                    _id: null,
                    avgTotal: { $avg: "$dailyTotal" }
                }
            }
        ]);

        const forecastAmount = avgSalesForDay.length > 0 ? avgSalesForDay[0].avgTotal : 0;
        const forecastInsight = forecastAmount > 0 ? {
            type: 'forecast',
            title: 'Yarın İçin Tahmin',
            message: `Geçmiş verilere göre yarın yaklaşık **${forecastAmount.toFixed(2)} ₺** ciro bekleniyor. Stoklarını ve personel planlamanı buna göre yapabilirsin.`,
            icon: 'trending-up'
        } : null;

        // 6. Weekly Comparison
        const startOfThisWeek = new Date();
        startOfThisWeek.setDate(today.getDate() - today.getDay());
        startOfThisWeek.setHours(0, 0, 0, 0);

        const startOfLastWeek = new Date(startOfThisWeek);
        startOfLastWeek.setDate(startOfLastWeek.getDate() - 7);
        const endOfLastWeek = new Date(startOfThisWeek);

        const thisWeekSales = await Order.aggregate([
            { $match: { cafe: cafeId, createdAt: { $gte: startOfThisWeek }, status: 'completed' } }, // [SECURE]
            { $group: { _id: null, total: { $sum: "$totalAmount" } } }
        ]);

        const lastWeekSales = await Order.aggregate([
            { $match: { cafe: cafeId, createdAt: { $gte: startOfLastWeek, $lt: endOfLastWeek }, status: 'completed' } }, // [SECURE]
            { $group: { _id: null, total: { $sum: "$totalAmount" } } }
        ]);

        const thisWeekTotal = thisWeekSales.length > 0 ? thisWeekSales[0].total : 0;
        const lastWeekTotal = lastWeekSales.length > 0 ? lastWeekSales[0].total : 0;

        let growthInsight = null;
        if (lastWeekTotal > 0) {
            const growthRate = ((thisWeekTotal - lastWeekTotal) / lastWeekTotal) * 100;
            const isGrowing = growthRate > 0;
            growthInsight = {
                type: isGrowing ? 'success' : 'warning',
                title: isGrowing ? 'Büyüme Sinyali 🚀' : 'Düşüş Uyarısı 📉',
                message: `Bu hafta satışların geçen haftanın aynı dönemine göre **%${Math.abs(growthRate).toFixed(1)} ${isGrowing ? 'arttı' : 'azaldı'}**. (${thisWeekTotal} ₺ vs ${lastWeekTotal} ₺)`,
                icon: isGrowing ? 'trending-up' : 'trending-down'
            };
        }

        const insights = [growthInsight, forecastInsight, staffInsight, timeInsight, stockInsight, pairingInsight].filter(i => i !== null);

        if (insights.length === 0) {
            insights.push({
                type: 'info',
                title: 'Veri Toplanıyor',
                message: 'Henüz analiz yapacak kadar yeterli veri yok. Satışlar arttıkça yapay zeka önerileri burada belirecek.',
                icon: 'info'
            });
        }

        res.status(200).json({
            status: 'success',
            data: { insights }
        });

    } catch (error) {
        console.error('Insight Error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Analiz oluşturulurken bir hata oluştu.'
        });
    }
};

export default { getInsights };
