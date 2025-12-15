import express from 'express';
import { login, register, setupFounder } from '../controllers/authController.js';
import { authMiddleware } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/login', login);
// Register rotası artık authMiddleware ile korunmalı çünkü sadece yetkili kullanıcılar yeni kullanıcı ekleyebilir
// Ancak ilk kurulum için açık bir kapı bırakmak gerekebilir mi? Hayır, setup-founder var.
router.post('/register', authMiddleware, register);
router.get('/setup', setupFounder);

export default router;
