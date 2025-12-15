import mongoose from 'mongoose';

const supplyOrderSchema = new mongoose.Schema({
    ingredient: { type: mongoose.Schema.Types.ObjectId, ref: 'Ingredient', required: true },
    quantity: { type: Number, required: true }, // Ordered quantity (in units)
    cost: { type: Number, required: true }, // Total cost
    description: { type: String },
    supplier: { type: String },
    status: {
        type: String,
        enum: ['pending', 'completed', 'cancelled'],
        default: 'pending'
    },
    orderedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    receivedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // Cashier who confirmed
    cafe: { type: mongoose.Schema.Types.ObjectId, ref: 'Cafe', required: true },
    receivedAt: { type: Date }
}, { timestamps: true });

export default mongoose.model('SupplyOrder', supplyOrderSchema);
