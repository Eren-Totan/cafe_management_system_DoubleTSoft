import mongoose from 'mongoose';

const tableSchema = new mongoose.Schema({
    name: { type: String, required: true }, // [MODIFIED] Global unique kaldırıldı
    status: { type: String, enum: ['empty', 'occupied', 'reserved'], default: 'empty' },
    currentOrder: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', default: null },
    cafe: { type: mongoose.Schema.Types.ObjectId, ref: 'Cafe', required: true }
}, { timestamps: true });

// [NEW] Her kafe içinde isim benzersiz olmalı (Cafe A'da Masa 1 olabilir, Cafe B'de de Masa 1 olabilir)
tableSchema.index({ name: 1, cafe: 1 }, { unique: true });

export default mongoose.model('Table', tableSchema);
