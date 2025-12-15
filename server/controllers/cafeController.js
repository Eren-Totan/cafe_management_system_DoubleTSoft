import Cafe from '../models/Cafe.js';
import User from '../models/User.js';
import Product from '../models/Product.js';
import Table from '../models/Table.js';
import Order from '../models/Order.js';
import ZReport from '../models/ZReport.js';

export const createCafe = async (req, res) => {
    try {
        const { name, address, contactNumber, serviceType, loyaltyEnabled } = req.body;

        // Sadece Founder kafe oluşturabilir (Middleware ile de korunmalı)
        if (req.user.role !== 'founder') {
            return res.status(403).json({ message: 'Sadece Founder kafe oluşturabilir.' });
        }

        const cafe = new Cafe({
            name,
            address,
            contactNumber,
            serviceType,
            loyaltyEnabled: loyaltyEnabled || false,
            founder: req.user.userId,
            licenseKey: Math.random().toString(36).substring(2, 10).toUpperCase() // [NEW] 8 haneli random key
        });

        await cafe.save();
        res.status(201).json(cafe);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const getAllCafes = async (req, res) => {
    try {
        // Founder tüm kafeleri görür
        if (req.user.role === 'founder') {
            const cafes = await Cafe.find().populate('founder', 'username fullName');
            return res.json(cafes);
        }

        // Admin/Personel sadece kendi kafesini görür (veya göremez, ihtiyaca göre)
        // Şimdilik sadece Founder için açıyoruz bu listeyi
        return res.status(403).json({ message: 'Yetkisiz işlem.' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const getMyCafe = async (req, res) => {
    try {
        const cafeId = req.user.cafeId;
        if (!cafeId) return res.status(404).json({ message: 'Kafeniz bulunamadı.' });

        const cafe = await Cafe.findById(cafeId);
        res.json(cafe);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const createCafeAdmin = async (req, res) => {
    try {
        const { cafeId } = req.params;
        const { username, password, fullName } = req.body;

        // Cafe var mı kontrol et
        const cafe = await Cafe.findById(cafeId);
        if (!cafe) return res.status(404).json({ message: 'Kafe bulunamadı.' });

        // Kullanıcı adı kontrolü
        const existingUser = await User.findOne({ username });
        if (existingUser) return res.status(400).json({ message: 'Kullanıcı adı dolu.' });

        const user = new User({
            username,
            password, // Model hashleyecek
            fullName,
            role: 'admin',
            cafe: cafeId
        });

        await user.save();
        res.status(201).json({ message: 'Admin başarıyla oluşturuldu.', user });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const deleteCafe = async (req, res) => {
    try {
        const { id } = req.params;

        // Sadece Founder silebilir
        if (req.user.role !== 'founder') {
            return res.status(403).json({ message: 'Sadece Founder kafe silebilir.' });
        }

        const cafe = await Cafe.findById(id);
        if (!cafe) return res.status(404).json({ message: 'Kafe bulunamadı.' });

        // İlişkili tüm verileri sil (Cascading Delete)
        await User.deleteMany({ cafe: id });
        await Product.deleteMany({ cafe: id });
        await Table.deleteMany({ cafe: id });
        await Order.deleteMany({ cafe: id });
        await ZReport.deleteMany({ cafe: id });

        await Cafe.findByIdAndDelete(id);

        res.json({ message: 'Kafe ve ilişkili tüm veriler silindi.' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
}


// [NEW] Lisans Doğrulama
export const verifyLicense = async (req, res) => {
    try {
        const { licenseKey } = req.body;
        // Kullanıcının bağlı olduğu kafeyi bul
        // Not: Bu endpoint için kullanıcının giriş yapmış olması gerekir (Auth middleware)
        const cafeId = req.user.cafeId;

        if (!cafeId) return res.status(400).json({ message: 'Kullanıcı bir kafeye bağlı değil.' });

        const cafe = await Cafe.findById(cafeId);
        if (!cafe) return res.status(404).json({ message: 'Kafe bulunamadı.' });

        // Büyük küçük harf duyarlılığını kaldırmak için upperCase yapabiliriz veya tam eşleşme
        if (cafe.licenseKey === licenseKey.trim()) {
            cafe.isLicenseActive = true;
            await cafe.save();
            return res.json({ message: 'Lisans başarıyla doğrulandı! Hoş geldiniz.', success: true });
        } else {
            return res.status(400).json({ message: 'Geçersiz lisans anahtarı!', success: false });
        }

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// [NEW] Ayarları Güncelle
export const updateCafeSettings = async (req, res) => {
    try {
        const cafeId = req.user.cafeId;
        const { invoiceSettings } = req.body;

        if (!cafeId) return res.status(404).json({ message: 'Kafe bulunamadı.' });

        const cafe = await Cafe.findById(cafeId);
        if (!cafe) return res.status(404).json({ message: 'Kafe bulunamadı.' });

        if (invoiceSettings) {
            cafe.invoiceSettings = { ...cafe.invoiceSettings, ...invoiceSettings };
        }

        await cafe.save();
        res.json(cafe);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};


// [NEW] Kurucu İçin Kafe Güncelleme
export const updateCafe = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, address, contactNumber, serviceType, loyaltyEnabled } = req.body;

        if (req.user.role !== 'founder') {
            return res.status(403).json({ message: 'Yetkisiz işlem.' });
        }

        const cafe = await Cafe.findByIdAndUpdate(
            id,
            { name, address, contactNumber, serviceType, loyaltyEnabled },
            { new: true } // Güncellenmiş veriyi döndür
        );

        if (!cafe) {
            return res.status(404).json({ message: 'Kafe bulunamadı.' });
        }

        res.json(cafe);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
