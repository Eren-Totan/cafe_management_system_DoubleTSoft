import jwt from 'jsonwebtoken';

export const authMiddleware = (req, res, next) => {
    try {
        const token = req.headers.authorization?.split(' ')[1];
        if (!token) return res.status(401).json({ message: 'Yetkisiz erişim! Token yok.' });

        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'gizli-anahtar');
        req.user = decoded; // { userId, role, cafeId? }
        next();
    } catch (error) {
        res.status(401).json({ message: 'Geçersiz token!' });
    }
};

// Belirli rollere izin veren middleware
export const checkRole = (roles) => {
    return (req, res, next) => {
        if (!roles.includes(req.user.role)) {
            return res.status(403).json({ message: 'Bu işlem için yetkiniz yok!' });
        }
        next();
    };
};

import Cafe from '../models/Cafe.js';

// Lisans Kontrolü
export const checkLicense = async (req, res, next) => {
    try {
        // User yoksa veya Founder etkilenmezse
        if (!req.user || req.user.role === 'founder') return next();

        if (!req.user.cafeId) return next(); // Cafe'ye bağlı değilse (örn. sistemsel bir rol) geç

        const cafe = await Cafe.findById(req.user.cafeId);

        if (!cafe) {
            return res.status(404).json({ message: 'Kafe bulunamadı!' });
        }

        if (!cafe.isLicenseActive) {
            return res.status(403).json({
                message: 'Lisans aktif değil! Lütfen lisans anahtarınızı giriniz.',
                code: 'LICENSE_REQUIRED'
            });
        }

        next();
    } catch (error) {
        res.status(500).json({ message: 'Lisans kontrolü sırasında hata oluştu.' });
    }
};
