import mongoose from 'mongoose';

const ingredientSchema = new mongoose.Schema({
    name: { type: String, required: true },
    unit: { type: String, required: true }, // kg, lt, adet, gr, ml
    currentStock: { type: Number, default: 0 },
    costPerUnit: { type: Number, default: 0 }, // Birim maliyet
    threshold: { type: Number, default: 0 }, // Kritik stok seviyesi
    cafe: { type: mongoose.Schema.Types.ObjectId, ref: 'Cafe', required: true }
}, { timestamps: true });

export default mongoose.model('Ingredient', ingredientSchema);
