import express from 'express';
import {
    getDashboardStats,
    getDepartmentReport,
    getMonthlyCollectionReport
} from '../controllers/reportController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// All routes are protected
router.use(protect);

// Reports routes
router.get('/dashboard', getDashboardStats);
router.get('/department', getDepartmentReport);
router.get('/monthly-collection', getMonthlyCollectionReport);

export default router;