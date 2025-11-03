const express = require('express');
const { body } = require('express-validator');
const propertyController = require('../controllers/propertyController');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

// Validation middleware
const createPropertyValidation = [
    body('title')
        .isLength({ min: 5, max: 200 })
        .withMessage('Title must be between 5 and 200 characters'),
    body('description')
        .isLength({ min: 10 })
        .withMessage('Description must be at least 10 characters long'),
    body('property_type')
        .isIn(['apartment', 'house', 'condo', 'townhouse', 'studio', 'penthouse'])
        .withMessage('Invalid property type'),
    body('listing_type')
        .isIn(['rent', 'sell'])
        .withMessage('Invalid listing type'),
    body('price')
        .isFloat({ min: 0 })
        .withMessage('Price must be a positive number'),
    body('bedrooms')
        .isInt({ min: 0 })
        .withMessage('Bedrooms must be a non-negative integer'),
    body('bathrooms')
        .isFloat({ min: 0 })
        .withMessage('Bathrooms must be a non-negative number'),
    body('area_sqft')
        .optional()
        .isFloat({ min: 0 })
        .withMessage('Area must be a positive number'),
    body('address')
        .notEmpty()
        .withMessage('Address is required'),
    body('city')
        .notEmpty()
        .withMessage('City is required'),
    body('state')
        .notEmpty()
        .withMessage('State is required'),
    body('zip_code')
        .notEmpty()
        .withMessage('Zip code is required'),
    body('year_built')
        .optional()
        .isInt({ min: 1800, max: new Date().getFullYear() })
        .withMessage('Year built must be between 1800 and current year'),
    body('parking_spaces')
        .optional()
        .isInt({ min: 0 })
        .withMessage('Parking spaces must be a non-negative integer'),
    body('furnished')
        .optional()
        .isBoolean()
        .withMessage('Furnished must be a boolean'),
    body('pet_friendly')
        .optional()
        .isBoolean()
        .withMessage('Pet friendly must be a boolean'),
    body('available_from')
        .optional()
        .isISO8601()
        .withMessage('Available from must be a valid date'),
    body('amenities')
        .optional()
        .isArray()
        .withMessage('Amenities must be an array')
];

const updatePropertyValidation = [
    body('title')
        .optional()
        .isLength({ min: 5, max: 200 })
        .withMessage('Title must be between 5 and 200 characters'),
    body('description')
        .optional()
        .isLength({ min: 10 })
        .withMessage('Description must be at least 10 characters long'),
    body('property_type')
        .optional()
        .isIn(['apartment', 'house', 'condo', 'townhouse', 'studio', 'penthouse'])
        .withMessage('Invalid property type'),
    body('listing_type')
        .optional()
        .isIn(['rent', 'sell'])
        .withMessage('Invalid listing type'),
    body('price')
        .optional()
        .isFloat({ min: 0 })
        .withMessage('Price must be a positive number'),
    body('bedrooms')
        .optional()
        .isInt({ min: 0 })
        .withMessage('Bedrooms must be a non-negative integer'),
    body('bathrooms')
        .optional()
        .isFloat({ min: 0 })
        .withMessage('Bathrooms must be a non-negative number'),
    body('area_sqft')
        .optional()
        .isFloat({ min: 0 })
        .withMessage('Area must be a positive number'),
    body('address')
        .optional()
        .notEmpty()
        .withMessage('Address cannot be empty'),
    body('city')
        .optional()
        .notEmpty()
        .withMessage('City cannot be empty'),
    body('state')
        .optional()
        .notEmpty()
        .withMessage('State cannot be empty'),
    body('zip_code')
        .optional()
        .notEmpty()
        .withMessage('Zip code cannot be empty'),
    body('status')
        .optional()
        .isIn(['available', 'pending', 'sold', 'rented'])
        .withMessage('Invalid status')
];

// Public routes
router.get('/', propertyController.getAllProperties);
router.get('/featured', propertyController.getFeaturedProperties);
router.get('/amenities', propertyController.getAllAmenities);
router.get('/:id', propertyController.getPropertyById);

// Protected routes
router.post('/', authenticateToken, authorizeRoles('seller', 'agent', 'admin'), createPropertyValidation, propertyController.createProperty);
router.put('/:id', authenticateToken, authorizeRoles('seller', 'agent', 'admin'), updatePropertyValidation, propertyController.updateProperty);
router.delete('/:id', authenticateToken, authorizeRoles('seller', 'agent', 'admin'), propertyController.deleteProperty);
router.get('/user/my-properties', authenticateToken, propertyController.getUserProperties);

module.exports = router;
