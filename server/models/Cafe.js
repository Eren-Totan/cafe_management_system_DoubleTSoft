import mongoose from 'mongoose';

const cafeSchema = new mongoose.Schema({
    name: { type: String, required: true },
    address: { type: String },
    contactNumber: { type: String },
    subscriptionStatus: { type: String, enum: ['active', 'inactive'], default: 'active' },
    serviceType: { type: String, enum: ['table_service', 'self_service'], default: 'table_service' },
    founder: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // Kafeyi oluşturan kurucu (opsiyonel referans)
    licenseKey: { type: String, unique: true }, // [NEW] Lisans Anahtarı
    isLicenseActive: { type: Boolean, default: false }, // [NEW] Lisans durumu (Varsayılan: Kilitli)

    // [NEW] Fatura/Fiş Numaralandırma Ayarları
    invoiceSettings: {
        enabled: { type: Boolean, default: false },
        invoicePrefix: { type: String, default: 'FAT' },
        receiptPrefix: { type: String, default: 'FIS' },
        lastInvoiceNumber: { type: Number, default: 0 },
        lastReceiptNumber: { type: Number, default: 0 }
    },

    // [NEW] Loyalty Ayarı
    loyaltyEnabled: { type: Boolean, default: false },

    // [NEW] POS / ÖKC Entegrasyon Ayarları (GMP3)
    posDeviceIp: { type: String, default: '192.168.1.100' },
    posDevicePort: { type: Number, default: 8888 },
    posDevicePassword: { type: String, default: '1234' }
}, { timestamps: true });

export default mongoose.model('Cafe', cafeSchema);
