// routes/feeRoutes.js
import express from 'express';
import { body } from 'express-validator';
import {
    recordPayment,
    getTransactions,
    getTransaction,
    generateReceipt,
    processRefund,
    adjustAdvance
} from '../controllers/feeController.js';
import { generatePESReceipt } from '../controllers/pdfController.js';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validation.js';

const router = express.Router();

// Validation rules
const paymentValidation = [
    body('studentId').isMongoId().withMessage('Valid student ID is required'),
    body('amount').isFloat({ min: 1 }).withMessage('Amount must be greater than 0'),
    body('paymentMode').isIn(['cash', 'cheque', 'online', 'card']).withMessage('Invalid payment mode'),
    body('academicYear').notEmpty().withMessage('Academic year is required'),
    body('semester').isInt({ min: 1, max: 8 }).withMessage('Semester must be between 1 and 8')
];

const refundValidation = [
    body('studentId').isMongoId().withMessage('Valid student ID is required'),
    body('amount').isFloat({ min: 1 }).withMessage('Refund amount must be greater than 0'),
    body('paymentMode').isIn(['cash', 'cheque', 'online', 'card']).withMessage('Invalid payment mode'),
    body('remarks').optional().isString()
];

// All routes are protected
router.use(protect);

// Payment Routes
router.post('/pay', authorize('staff', 'accountant', 'admin'), validate(paymentValidation), recordPayment);
router.post('/refund', authorize('admin', 'accountant'), validate(refundValidation), processRefund);
router.post('/adjust', authorize('admin', 'accountant'), adjustAdvance);

// Transaction Routes
router.get('/transactions', getTransactions);
router.get('/transactions/:id', getTransaction);

// Receipt Routes
router.get('/receipt/:id', generateReceipt); // Simple receipt
router.get('/pes-receipt/:id', generatePESReceipt); // PES style receipt

export default router;