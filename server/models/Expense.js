import mongoose from 'mongoose';

const expenseSchema = new mongoose.Schema({
    description: { type: String, required: true },
    amount: { type: Number, required: true },
    category: {
        type: String,
        enum: ['rent', 'bills', 'salary', 'supplies', 'other', 'tip_distribution'],
        required: true
    },
    frequency: {
        type: String,
        enum: ['onetime', 'daily', 'weekly', 'monthly', 'yearly'],
        default: 'onetime'
    },
    date: { type: Date, default: Date.now },
    cafe: { type: mongoose.Schema.Types.ObjectId, ref: 'Cafe', required: true }
}, { timestamps: true });

export default mongoose.model('Expense', expenseSchema);
