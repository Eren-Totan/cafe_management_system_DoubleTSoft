import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Cafe from '../models/Cafe.js';

dotenv.config();

const recoverLicenses = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/cafe-management-system');
        console.log('✅ Bağlantı Başarılı');

        const cafes = await Cafe.find({}, 'name licenseKey isLicenseActive');

        console.log('\n🔍 BULUNAN KAFELER VE LİSANS ANAHTARLARI:');
        console.log('--------------------------------------------------');

        if (cafes.length === 0) {
            console.log('❌ Hiç kafe bulunamadı.');
        } else {
            cafes.forEach(cafe => {
                console.log(`🏠 Kafe Adı: ${cafe.name}`);
                console.log(`🔑 Lisans Key: ${cafe.licenseKey}`);
                console.log(`activasyon Durumu: ${cafe.isLicenseActive ? '✅ Aktif' : '❌ Pasif'}`);
                console.log('--------------------------------------------------');
            });
        }

        process.exit();
    } catch (error) {
        console.error('Hata:', error);
        process.exit(1);
    }
};

recoverLicenses();
