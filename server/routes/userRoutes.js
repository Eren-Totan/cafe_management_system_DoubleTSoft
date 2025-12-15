import express from 'express';
import User from '../models/User.js';
import bcrypt from 'bcryptjs';

const router = express.Router();

// Tüm kullanıcıları getir (Sadece kendi kafesi)
router.get('/', async (req, res) => {
    try {
        // Admin sadece kendi kafesindeki personeli görür
        // Founder hesabını listeden gizle
        const users = await User.find({
            cafe: req.user.cafeId,
            role: { $ne: 'founder' }
        });
        res.json(users);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Yeni kullanıcı ekle (Admin eklerse otomatik cafe atanır)
router.post('/', async (req, res) => {
    try {
        const { username, password, fullName, role, salaryType, salaryAmount } = req.body;

        const existingUser = await User.findOne({ username });
        if (existingUser) return res.status(400).json({ message: 'Kullanıcı adı dolu.' });

        const user = new User({
            username,
            password, // Model pre-save hook ile hashleyecek
            fullName,
            role,
            salaryType,
            salaryAmount,
            cafe: req.user.cafeId // Adminin kafesine ekle
        });

        await user.save();
        res.status(201).json(user);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

// Kullanıcı Güncelle (Cafe kontrolü)
router.put('/:id', async (req, res) => {
    try {
        const { username, password, fullName, role, salaryType, salaryAmount, monthlyHours } = req.body;
        const userToUpdate = await User.findById(req.params.id);

        if (!userToUpdate) {
            return res.status(404).json({ message: 'Kullanıcı bulunamadı.' });
        }

        // Sadece kendi kafesindeki personeli güncelleyebilir
        if (!userToUpdate.cafe || userToUpdate.cafe.toString() !== req.user.cafeId) {
            return res.status(403).json({ message: 'Bu kullanıcıyı güncelleme yetkiniz yok.' });
        }

        // Founder güncellenemez
        if (userToUpdate.role === 'founder') {
            return res.status(403).json({ message: 'Founder hesabı buradan güncellenemez!' });
        }

        userToUpdate.username = username || userToUpdate.username;
        userToUpdate.fullName = fullName || userToUpdate.fullName;
        userToUpdate.role = role || userToUpdate.role;
        userToUpdate.salaryType = salaryType || userToUpdate.salaryType;
        userToUpdate.salaryAmount = salaryAmount !== undefined ? salaryAmount : userToUpdate.salaryAmount;
        userToUpdate.monthlyHours = monthlyHours !== undefined ? monthlyHours : userToUpdate.monthlyHours;

        if (password && password.trim() !== '') {
            userToUpdate.password = password; // Pre-save hook hashleyecek
        }

        await userToUpdate.save();
        res.json(userToUpdate);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Kullanıcı sil (Cafe kontrolü)
router.delete('/:id', async (req, res) => {
    try {
        // Silinecek kullanıcıyı bul
        const userToDelete = await User.findById(req.params.id);

        if (!userToDelete) {
            return res.status(404).json({ message: 'Kullanıcı bulunamadı.' });
        }

        // Founder silinemez
        if (userToDelete.role === 'founder') {
            return res.status(403).json({ message: 'Founder hesabı silinemez!' });
        }

        // Sadece kendi kafesindeki personeli silebilir
        if (!userToDelete.cafe || userToDelete.cafe.toString() !== req.user.cafeId) {
            return res.status(403).json({ message: 'Bu kullanıcıyı silme yetkiniz yok.' });
        }

        await User.findByIdAndDelete(req.params.id);
        res.json({ message: 'Kullanıcı silindi.' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

export default router;
