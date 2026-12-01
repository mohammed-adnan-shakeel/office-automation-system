import express from 'express';
import { body } from 'express-validator';
import {
    getStudents,
    getStudent,
    createStudent,
    updateStudent,
    deleteStudent,
    getStudentsWithDues,
    getStudentsWithAdvance
} from '../controllers/studentController.js';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validation.js';

const router = express.Router();

// Create student (all required)
const createStudentValidation = [
    body('name').notEmpty().withMessage('Name is required'),
    body('rollNo')
        .notEmpty().withMessage('Roll number is required')
        .isInt({ min: 1 }).withMessage('Roll number must be a positive integer'),
    body('registerNo').notEmpty().withMessage('Register number is required'),
    body('department')
        .isIn(['CSE', 'ECE', 'ME', 'CIVIL', 'EEE'])
        .withMessage('Invalid department'),
    body('year')
        .isInt({ min: 1, max: 4 })
        .withMessage('Year must be between 1 and 4'),
    body('semester')
        .isInt({ min: 1, max: 8 })
        .withMessage('Semester must be between 1 and 8'),
    body('email').isEmail().withMessage('Please include a valid email'),
    body('phone').notEmpty().withMessage('Phone number is required'),
    body('address').notEmpty().withMessage('Address is required'),
    body('totalFees')
        .isFloat({ min: 0 })
        .withMessage('Total fees must be a positive number')
];

// Update student (optional fields)
const updateStudentValidation = [
    body('email').optional().isEmail().withMessage('Invalid email'),
    body('rollNo').optional().isInt({ min: 1 }).withMessage('Roll number must be positive'),
    body('year')
        .optional()
        .isInt({ min: 1, max: 4 })
        .withMessage('Year must be between 1 and 4'),
    body('semester')
        .optional()
        .isInt({ min: 1, max: 8 })
        .withMessage('Semester must be between 1 and 8'),
    body('totalFees')
        .optional()
        .isFloat({ min: 0 })
        .withMessage('Total fees must be a positive number'),
    body('status')
        .optional()
        .isIn(['active', 'inactive'])
        .withMessage('Invalid status')
];

// All routes are protected
router.use(protect);

// Special list routes FIRST
router.get('/dues', authorize('admin', 'accountant'), getStudentsWithDues);
router.get('/advance', authorize('admin', 'accountant'), getStudentsWithAdvance);

// Normal routes - GET /api/students with query parameters (no validation needed for query params)
router.get('/', getStudents);
router.get('/:id', getStudent);

// Admin and Staff only routes
router.post('/', authorize('admin', 'staff'), validate(createStudentValidation), createStudent);
router.put('/:id', authorize('admin', 'staff'), validate(updateStudentValidation), updateStudent);

// Admin only routes
router.delete('/:id', authorize('admin'), deleteStudent);

export default router;