import mongoose from 'mongoose';

const productSchema = new mongoose.Schema({
    name: { type: String, required: true },
    price: { type: Number, required: true },
    vatRate: { type: Number, default: 0 },
    // Eski Sistem (Deprecated)
    mainCategory: { type: String, default: 'Genel' },
    category: { type: String },
    // Yeni Sistem (3-Fazlı)
    categoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'Category' }, // En alt seviye kategori ID'si
    stock: { type: Number, default: 0 },
    cafe: { type: mongoose.Schema.Types.ObjectId, ref: 'Cafe', required: true },
    image: { type: String }, // Opsiyonel resim URL
    variationGroups: [{ type: mongoose.Schema.Types.ObjectId, ref: 'VariationGroup' }],
    description: { type: String }, // Opsiyonel açıklama
    recipe: [{
        ingredient: { type: mongoose.Schema.Types.ObjectId, ref: 'Ingredient', required: true },
        amount: { type: Number, required: true } // Gereken miktar (Ingredient biriminde)
    }]
}, { timestamps: true });

export default mongoose.model('Product', productSchema);
