const express = require('express');
const { body } = require('express-validator');
const inquiryController = require('../controllers/inquiryController');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

// Validation middleware
const submitInquiryValidation = [
    body('name')
        .isLength({ min: 2, max: 100 })
        .withMessage('Name must be between 2 and 100 characters'),
    body('email')
        .isEmail()
        .withMessage('Please provide a valid email address'),
    body('phone')
        .optional()
        .isMobilePhone()
        .withMessage('Please provide a valid phone number'),
    body('message')
        .isLength({ min: 10, max: 1000 })
        .withMessage('Message must be between 10 and 1000 characters'),
    body('inquiry_type')
        .optional()
        .isIn(['general', 'property', 'roommate'])
        .withMessage('Invalid inquiry type'),
    body('property_id')
        .optional()
        .isInt({ min: 1 })
        .withMessage('Property ID must be a positive integer')
];

const updateInquiryStatusValidation = [
    body('status')
        .isIn(['new', 'read', 'replied', 'closed'])
        .withMessage('Invalid status')
];

// Public routes
router.post('/', submitInquiryValidation, inquiryController.submitInquiry);

// Admin routes
router.get('/', authenticateToken, authorizeRoles('admin'), inquiryController.getAllInquiries);
router.put('/:id/status', authenticateToken, authorizeRoles('admin'), updateInquiryStatusValidation, inquiryController.updateInquiryStatus);
router.get('/stats', authenticateToken, authorizeRoles('admin'), inquiryController.getInquiryStats);

module.exports = router;
