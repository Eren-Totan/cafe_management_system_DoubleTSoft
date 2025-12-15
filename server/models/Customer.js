import mongoose from 'mongoose';

const customerSchema = new mongoose.Schema({
    phoneNumber: { type: String, required: true }, // 0555...
    fullName: { type: String, default: 'Misafir' },
    points: { type: Number, default: 0 },
    cafe: { type: mongoose.Schema.Types.ObjectId, ref: 'Cafe', required: true },
    transactions: [{
        type: { type: String, enum: ['earn', 'redeem'], required: true },
        amount: { type: Number, required: true },
        date: { type: Date, default: Date.now },
        orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' } // Hangi siparişten?
    }]
}, { timestamps: true });

// Bir kafede aynı numara sadece bir kez olabilir
customerSchema.index({ cafe: 1, phoneNumber: 1 }, { unique: true });

export default mongoose.model('Customer', customerSchema);
