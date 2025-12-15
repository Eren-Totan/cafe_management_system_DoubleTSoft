import mongoose from 'mongoose';

const zReportSchema = new mongoose.Schema({
    date: { type: Date, default: Date.now },
    totalSales: { type: Number, required: true },
    cashSales: { type: Number, required: true },
    creditCardSales: { type: Number, required: true },
    totalOrders: { type: Number, required: true },
    cafe: { type: mongoose.Schema.Types.ObjectId, ref: 'Cafe', required: true },
    generatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    period: { type: String, enum: ['daily', 'monthly', 'yearly'], default: 'daily' }, // [NEW] Rapor Tipi
    startTime: { type: Date }, // [NEW] Rapor Başlangıcı
    endTime: { type: Date },    // [NEW] Rapor Bitişi
    productBreakdown: [{
        name: { type: String, required: true },
        quantity: { type: Number, required: true },
        revenue: { type: Number, required: true }
    }]
}, { timestamps: true });

export default mongoose.model('ZReport', zReportSchema);
