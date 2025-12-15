import mongoose from 'mongoose';

const orderItemSchema = new mongoose.Schema({
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    name: { type: String, required: true },
    quantity: { type: Number, required: true },
    price: { type: Number, required: true },
    vatRate: { type: Number, default: 0 },
    preparedQuantity: { type: Number, default: 0 },
    optionText: { type: String }, // [NEW] Varyasyon metni (Örn: "Orta, Az Şekerli")
    selectedOptions: { type: Object } // [NEW] Seçilen opsiyon ID'leri
});

const orderSchema = new mongoose.Schema({
    items: [orderItemSchema],
    totalAmount: { type: Number, required: true }, // Satış Fiyatı Toplamı
    totalCost: { type: Number, default: 0 }, // [NEW] Maliyet Toplamı (Snapshot)
    tip: { type: Number, default: 0 },
    paymentMethod: { type: String, enum: ['cash', 'credit_card'], required: true },
    cashier: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    table: { type: mongoose.Schema.Types.ObjectId, ref: 'Table' },
    cafe: { type: mongoose.Schema.Types.ObjectId, ref: 'Cafe', required: true },
    status: { type: String, enum: ['completed', 'cancelled', 'active', 'pending'], default: 'completed' },
    kitchenStatus: { type: String, enum: ['pending', 'active', 'completed', 'cancelled'], default: 'pending' },
    barStatus: { type: String, enum: ['pending', 'active', 'completed', 'cancelled'], default: 'pending' },
    isTipDistributed: { type: Boolean, default: false }, // [NEW] Bahşiş dağıtıldı mı?
    invoiceNumber: { type: String }, // [NEW] Atanan Fatura No
    receiptNumber: { type: String }  // [NEW] Atanan Fiş No
}, { timestamps: true });

export default mongoose.model('Order', orderSchema);
