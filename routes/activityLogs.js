import express from 'express';
import {
  getActivityLogs,
  getActivityById,
  deleteActivityLog
} from '../controllers/activityLogController.js';
import { authMiddleware, adminMiddleware } from '../middleware/auth.js';

const router = express.Router();

// Admin routes only
router.get('/', authMiddleware, adminMiddleware, getActivityLogs);
router.get('/:id', authMiddleware, adminMiddleware, getActivityById);
router.delete('/:id', authMiddleware, adminMiddleware, deleteActivityLog);

export default router;
