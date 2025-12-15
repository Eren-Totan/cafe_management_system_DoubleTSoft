import express from 'express';
import PosService from '../services/PosService.js';
import Cafe from '../models/Cafe.js';
import { authMiddleware } from '../middleware/authMiddleware.js';

const router = express.Router();

// POST /api/pos/charge
// Triggers the physical fiscal device
router.post('/charge', authMiddleware, async (req, res) => {
    try {
        const { amount } = req.body;
        const cafeId = req.user.cafeId;

        if (!amount || amount <= 0) {
            return res.status(400).json({ message: 'Geçersiz tutar.' });
        }

        // Get Cafe Settings
        const cafe = await Cafe.findById(cafeId);
        if (!cafe) {
            return res.status(404).json({ message: 'Kafe bulunamadı.' });
        }

        if (!cafe.posDeviceIp) {
            // If internal IP is not set, we can't connect.
            // But for simulation, we can assume a default if not set, or fail.
            // Let's rely on default '192.168.1.100' in model or user input.
        }

        console.log(`[POS API] Initiating Charge: ${amount} TL for Cafe: ${cafe.name}`);

        // Call the Physical Device Service
        const result = await PosService.charge(
            cafe.posDeviceIp,
            cafe.posDevicePort,
            cafe.posDevicePassword,
            amount
        );

        res.json(result);

    } catch (error) {
        console.error('[POS API] Charge Error:', error);
        res.status(500).json({
            message: 'POS Cihazı ile iletişim kurulamadı.',
            error: error.message
        });
    }
});

export default router;
