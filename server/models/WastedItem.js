import mongoose from 'mongoose';

const wastedItemSchema = new mongoose.Schema({
    ingredient: { type: mongoose.Schema.Types.ObjectId, ref: 'Ingredient', required: true },
    amount: { type: Number, required: true },
    reason: { type: String, required: true },
    costLoss: { type: Number, required: true }, // O anki maliyet zararı
    date: { type: Date, default: Date.now },
    cafe: { type: mongoose.Schema.Types.ObjectId, ref: 'Cafe', required: true }
}, { timestamps: true });

export default mongoose.model('WastedItem', wastedItemSchema);
