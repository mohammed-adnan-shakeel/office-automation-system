// dashboard.js - FIXED VERSION
import express from "express";
import {
  getDashboardStats,
  getDepartmentStats,
  getMonthlyCollections,
  getRecentTransactions,
} from "../controllers/dashboardController.js"; // IMPORT FROM CONTROLLER
import { protect } from "../middleware/auth.js"; // ADD AUTH PROTECTION

const router = express.Router();

// Protect all dashboard routes
router.use(protect);

// Use controller functions
router.get("/stats", getDashboardStats);
router.get("/departments", getDepartmentStats);
router.get("/monthly-collections", getMonthlyCollections);
router.get("/recent-transactions", getRecentTransactions);

export default router;