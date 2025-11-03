const express = require('express');
const { body } = require('express-validator');
const roommateController = require('../controllers/roommateController');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Validation middleware
const createRoommateSearchValidation = [
    body('title')
        .isLength({ min: 5, max: 200 })
        .withMessage('Title must be between 5 and 200 characters'),
    body('description')
        .isLength({ min: 10, max: 1000 })
        .withMessage('Description must be between 10 and 1000 characters'),
    body('budget_min')
        .optional()
        .isFloat({ min: 0 })
        .withMessage('Minimum budget must be a positive number'),
    body('budget_max')
        .optional()
        .isFloat({ min: 0 })
        .withMessage('Maximum budget must be a positive number'),
    body('preferred_location')
        .notEmpty()
        .withMessage('Preferred location is required'),
    body('move_in_date')
        .optional()
        .isISO8601()
        .withMessage('Move-in date must be a valid date'),
    body('gender_preference')
        .optional()
        .isIn(['male', 'female', 'any'])
        .withMessage('Invalid gender preference'),
    body('age_range_min')
        .optional()
        .isInt({ min: 18, max: 100 })
        .withMessage('Minimum age must be between 18 and 100'),
    body('age_range_max')
        .optional()
        .isInt({ min: 18, max: 100 })
        .withMessage('Maximum age must be between 18 and 100'),
    body('lifestyle_preferences')
        .optional()
        .isLength({ max: 500 })
        .withMessage('Lifestyle preferences must be less than 500 characters')
];

const updateRoommateSearchValidation = [
    body('title')
        .optional()
        .isLength({ min: 5, max: 200 })
        .withMessage('Title must be between 5 and 200 characters'),
    body('description')
        .optional()
        .isLength({ min: 10, max: 1000 })
        .withMessage('Description must be between 10 and 1000 characters'),
    body('budget_min')
        .optional()
        .isFloat({ min: 0 })
        .withMessage('Minimum budget must be a positive number'),
    body('budget_max')
        .optional()
        .isFloat({ min: 0 })
        .withMessage('Maximum budget must be a positive number'),
    body('preferred_location')
        .optional()
        .notEmpty()
        .withMessage('Preferred location cannot be empty'),
    body('move_in_date')
        .optional()
        .isISO8601()
        .withMessage('Move-in date must be a valid date'),
    body('gender_preference')
        .optional()
        .isIn(['male', 'female', 'any'])
        .withMessage('Invalid gender preference'),
    body('age_range_min')
        .optional()
        .isInt({ min: 18, max: 100 })
        .withMessage('Minimum age must be between 18 and 100'),
    body('age_range_max')
        .optional()
        .isInt({ min: 18, max: 100 })
        .withMessage('Maximum age must be between 18 and 100'),
    body('lifestyle_preferences')
        .optional()
        .isLength({ max: 500 })
        .withMessage('Lifestyle preferences must be less than 500 characters'),
    body('is_active')
        .optional()
        .isBoolean()
        .withMessage('is_active must be a boolean')
];

// Public routes
router.get('/', roommateController.getAllRoommateSearches);
router.get('/:id', roommateController.getRoommateSearchById);

// Protected routes
router.post('/', authenticateToken, createRoommateSearchValidation, roommateController.createRoommateSearch);
router.put('/:id', authenticateToken, updateRoommateSearchValidation, roommateController.updateRoommateSearch);
router.delete('/:id', authenticateToken, roommateController.deleteRoommateSearch);
router.get('/user/my-searches', authenticateToken, roommateController.getUserRoommateSearches);

module.exports = router;
