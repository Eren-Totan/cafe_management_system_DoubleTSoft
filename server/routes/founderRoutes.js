import express from 'express';
import { checkRole } from '../middleware/authMiddleware.js';
import User from '../models/User.js';
import Cafe from '../models/Cafe.js';

const router = express.Router();

// Bu rotalar sadece Founder içindir
router.use(checkRole(['founder']));

// Dashboard istatistikleri
router.get('/stats', async (req, res) => {
    try {
        const totalCafes = await Cafe.countDocuments();
        const totalUsers = await User.countDocuments();
        res.json({ totalCafes, totalUsers });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Founder Yönetimi: Listele
router.get('/list', async (req, res) => {
    try {
        const founders = await User.find({ role: 'founder' }).select('-password');
        res.json(founders);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Founder Yönetimi: Yeni Ekle
router.post('/create-founder', async (req, res) => {
    try {
        const { username, password, fullName } = req.body;

        const existing = await User.findOne({ username });
        if (existing) return res.status(400).json({ message: 'Kullanıcı adı kullanımda.' });

        const founder = new User({
            username,
            password,
            fullName,
            role: 'founder'
        });

        await founder.save();
        res.status(201).json({ message: 'Yeni kurucu eklendi.', founder });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Founder Yönetimi: Sil
router.delete('/:id', async (req, res) => {
    try {
        if (req.params.id === req.user.userId) {
            return res.status(400).json({ message: 'Kendinizi silemezsiniz.' });
        }
        await User.findByIdAndDelete(req.params.id);
        res.json({ message: 'Kurucu silindi.' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

export default router;
