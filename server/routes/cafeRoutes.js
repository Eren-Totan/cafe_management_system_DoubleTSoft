import express from 'express';
import { createCafe, getAllCafes, getMyCafe, createCafeAdmin, deleteCafe, verifyLicense, updateCafeSettings, updateCafe } from '../controllers/cafeController.js';
import { checkRole } from '../middleware/authMiddleware.js';

const router = express.Router();

// [NEW] Lisans Doğrulama
router.post('/verify-license', verifyLicense);

// [NEW] Ayarlar
router.get('/settings', getMyCafe); // Mevcut fonksiyonu kullanabiliriz
router.put('/settings', checkRole(['admin', 'founder', 'manager']), updateCafeSettings);

// Sadece Founder kafe oluşturabilir ve tüm kafeleri görebilir
router.post('/', checkRole(['founder']), createCafe);
router.get('/', checkRole(['founder']), getAllCafes);
router.post('/:cafeId/admin', checkRole(['founder']), createCafeAdmin);
router.put('/:id', checkRole(['founder']), updateCafe); // [NEW] Kafe Güncelleme
router.delete('/:id', checkRole(['founder']), deleteCafe);

// Admin ve personel kendi kafesini görebilir
router.get('/my-cafe', getMyCafe);

export default router;
