import User from '../models/User.js';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';

export const login = async (req, res) => {
    try {
        const { username, password } = req.body;
        const user = await User.findOne({ username }).populate('cafe');

        if (!user || !(await user.comparePassword(password))) {
            return res.status(401).json({ message: 'Hatalı kullanıcı adı veya şifre!' });
        }

        const token = jwt.sign(
            { userId: user._id, role: user.role, cafeId: user.cafe?._id },
            process.env.JWT_SECRET || 'gizli-anahtar',
            { expiresIn: '1d' }
        );

        res.json({
            token,
            user: {
                id: user._id,
                username: user.username,
                role: user.role,
                fullName: user.fullName,
                cafe: user.cafe
            }
        });
    } catch (error) {
        res.status(500).json({ message: 'Sunucu hatası oluştu.' });
    }
};

export const register = async (req, res) => {
    try {
        const { username, password, fullName, role, cafeId } = req.body;
        const requesterRole = req.user.role;

        // Yetki Kontrolü
        if (requesterRole === 'founder') {
            if (role !== 'admin') {
                return res.status(403).json({ message: 'Founder sadece Admin oluşturabilir.' });
            }
        } else if (requesterRole === 'admin') {
            if (!['cashier', 'waiter', 'manager'].includes(role)) {
                return res.status(403).json({ message: 'Admin sadece Müdür, Kasiyer veya Garson oluşturabilir.' });
            }
            // Admin sadece kendi kafesine eleman ekleyebilir
            if (req.user.cafeId && cafeId && req.user.cafeId !== cafeId) {
                return res.status(403).json({ message: 'Sadece kendi kafenize personel ekleyebilirsiniz.' });
            }
        } else {
            return res.status(403).json({ message: 'Kullanıcı oluşturma yetkiniz yok.' });
        }

        const existingUser = await User.findOne({ username });
        if (existingUser) {
            return res.status(400).json({ message: 'Bu kullanıcı adı zaten kullanılıyor.' });
        }

        // Cafe ID belirle
        let targetCafeId = requesterRole === 'admin' ? req.user.cafeId : cafeId;

        // Founder ise ve cafeId yoksa hata ver (Admin oluştururken Users.jsx kullanılırsa)
        if (requesterRole === 'founder' && !targetCafeId) {
            // Ancak Users.jsx'te cafe seçimi yok. Bu yüzden Founder buradan ekleme yaparsa cafe'siz user oluşur.
            // Bunu engellemek için cafeId zorunlu kılınmalı veya Users.jsx güncellenmeli.
            // Şimdilik sadece uyarı/hata verelim.
            return res.status(400).json({ message: 'Founder olarak kullanıcı eklerken Cafe ID belirtmelisiniz veya Kafe Yönetimi sayfasını kullanmalısınız.' });
        }

        const user = new User({
            username,
            password, // Modelde hashleniyor
            fullName,
            role,
            cafe: targetCafeId
        });

        await user.save();
        res.status(201).json({ message: 'Kullanıcı başarıyla oluşturuldu.', user });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const setupFounder = async (req, res) => {
    try {
        let founder = await User.findOne({ role: 'founder' });

        if (founder) {
            founder.password = 'founder123'; // Model pre-save hook ile hashleyecek
            await founder.save();
            return res.json({ message: 'Founder şifresi sıfırlandı: founder / founder123' });
        }

        founder = new User({
            username: 'founder',
            password: 'founder123',
            fullName: 'Sistem Kurucusu',
            role: 'founder'
        });
        await founder.save();
        res.json({ message: 'Founder oluşturuldu: founder / founder123' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
