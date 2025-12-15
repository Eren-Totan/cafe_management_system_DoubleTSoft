import express from 'express';
import insightController from '../controllers/insightController.js';
import { authMiddleware, checkRole } from '../middleware/authMiddleware.js';

const router = express.Router();

// Protect all routes
router.use(authMiddleware);

// Restrict to Admin and Manager only
router.use(checkRole(['admin', 'manager']));

router.get('/', insightController.getInsights);

export default router;
