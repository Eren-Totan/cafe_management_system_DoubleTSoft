import mongoose from 'mongoose';

const optionSchema = new mongoose.Schema({
    name: { type: String, required: true },
    priceAdjustment: { type: Number, default: 0 }, // Extra cost, e.g., +10
    recipe: {
        ingredient: { type: mongoose.Schema.Types.ObjectId, ref: 'Ingredient' },
        amount: { type: Number, default: 0 } // Amount to deduct (e.g. 0.2 for 200ml)
    },
    blockedIngredient: { type: mongoose.Schema.Types.ObjectId, ref: 'Ingredient' } // [NEW] If selected, do NOT deduct this ingredient from base product
}, { _id: true });

const variationGroupSchema = new mongoose.Schema({
    name: { type: String, required: true }, // e.g., "Milk Options"
    type: {
        type: String,
        enum: ['SINGLE_SELECT', 'MULTI_SELECT'],
        default: 'SINGLE_SELECT'
    },
    minSelection: { type: Number, default: 0 }, // For validation (e.g., must pick at least 1)
    maxSelection: { type: Number, default: 1 }, // For Multi-select limits
    options: [optionSchema],
    cafeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Cafe', required: true },
    createdAt: { type: Date, default: Date.now }
});

export default mongoose.model('VariationGroup', variationGroupSchema);
