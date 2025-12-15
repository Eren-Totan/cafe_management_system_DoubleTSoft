import mongoose from 'mongoose';

const categorySchema = new mongoose.Schema({
    name: { type: String, required: true },
    cafe: { type: mongoose.Schema.Types.ObjectId, ref: 'Cafe', required: true },
    parent: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', default: null }, // Null ise Level 1
    level: { type: Number, default: 0 }, // 0: Main (İçecek), 1: Sub (Sıcak), 2: Deep (Kahve)
    order: { type: Number, default: 0 } // Sıralama için
}, { timestamps: true });

export default mongoose.model('Category', categorySchema);
