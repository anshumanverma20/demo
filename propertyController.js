const { pool } = require('../config/database');
const { validationResult } = require('express-validator');

// Get all properties with filters
const getAllProperties = async (req, res) => {
    try {
        const {
            page = 1,
            limit = 12,
            city,
            minPrice,
            maxPrice,
            propertyType,
            listingType,
            bedrooms,
            bathrooms,
            featured
        } = req.query;

        let query = `
            SELECT p.*, u.first_name, u.last_name, u.phone,
                   (SELECT image_url FROM property_images WHERE property_id = p.id AND is_primary = 1 LIMIT 1) as primary_image
            FROM properties p
            LEFT JOIN users u ON p.user_id = u.id
            WHERE p.status = 'available'
        `;
        
        const queryParams = [];

        // Apply filters
        if (city) {
            query += ' AND p.city LIKE ?';
            queryParams.push(`%${city}%`);
        }

        if (minPrice) {
            query += ' AND p.price >= ?';
            queryParams.push(minPrice);
        }

        if (maxPrice) {
            query += ' AND p.price <= ?';
            queryParams.push(maxPrice);
        }

        if (propertyType) {
            query += ' AND p.property_type = ?';
            queryParams.push(propertyType);
        }

        if (listingType) {
            query += ' AND p.listing_type = ?';
            queryParams.push(listingType);
        }

        if (bedrooms) {
            query += ' AND p.bedrooms >= ?';
            queryParams.push(bedrooms);
        }

        if (bathrooms) {
            query += ' AND p.bathrooms >= ?';
            queryParams.push(bathrooms);
        }

        if (featured === 'true') {
            query += ' AND p.featured = 1';
        }

        // Add ordering and pagination
        query += ' ORDER BY p.featured DESC, p.created_at DESC';
        query += ' LIMIT ? OFFSET ?';
        
        const offset = (page - 1) * limit;
        queryParams.push(parseInt(limit), offset);

        const [properties] = await pool.execute(query, queryParams);

        // Get total count for pagination
        let countQuery = 'SELECT COUNT(*) as total FROM properties WHERE status = "available"';
        const countParams = [];

        if (city) {
            countQuery += ' AND city LIKE ?';
            countParams.push(`%${city}%`);
        }

        if (minPrice) {
            countQuery += ' AND price >= ?';
            countParams.push(minPrice);
        }

        if (maxPrice) {
            countQuery += ' AND price <= ?';
            countParams.push(maxPrice);
        }

        if (propertyType) {
            countQuery += ' AND property_type = ?';
            countParams.push(propertyType);
        }

        if (listingType) {
            countQuery += ' AND listing_type = ?';
            countParams.push(listingType);
        }

        const [countResult] = await pool.execute(countQuery, countParams);
        const total = countResult[0].total;

        res.json({
            success: true,
            data: {
                properties,
                pagination: {
                    currentPage: parseInt(page),
                    totalPages: Math.ceil(total / limit),
                    totalItems: total,
                    itemsPerPage: parseInt(limit)
                }
            }
        });

    } catch (error) {
        console.error('Get properties error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// Get featured properties
const getFeaturedProperties = async (req, res) => {
    try {
        const [properties] = await pool.execute(`
            SELECT p.*, u.first_name, u.last_name,
                   (SELECT image_url FROM property_images WHERE property_id = p.id AND is_primary = 1 LIMIT 1) as primary_image
            FROM properties p
            LEFT JOIN users u ON p.user_id = u.id
            WHERE p.featured = 1 AND p.status = 'available'
            ORDER BY p.created_at DESC
            LIMIT 6
        `);

        res.json({
            success: true,
            data: properties
        });

    } catch (error) {
        console.error('Get featured properties error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// Get single property by ID
const getPropertyById = async (req, res) => {
    try {
        const { id } = req.params;

        // Get property details
        const [properties] = await pool.execute(`
            SELECT p.*, u.first_name, u.last_name, u.phone, u.email
            FROM properties p
            LEFT JOIN users u ON p.user_id = u.id
            WHERE p.id = ?
        `, [id]);

        if (properties.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Property not found'
            });
        }

        const property = properties[0];

        // Get property images
        const [images] = await pool.execute(
            'SELECT * FROM property_images WHERE property_id = ? ORDER BY is_primary DESC, id ASC',
            [id]
        );

        // Get property amenities
        const [amenities] = await pool.execute(`
            SELECT a.name, a.category
            FROM amenities a
            JOIN property_amenities pa ON a.id = pa.amenity_id
            WHERE pa.property_id = ?
        `, [id]);

        res.json({
            success: true,
            data: {
                ...property,
                images,
                amenities
            }
        });

    } catch (error) {
        console.error('Get property error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// Create new property
const createProperty = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                message: 'Validation errors',
                errors: errors.array()
            });
        }

        const {
            title,
            description,
            property_type,
            listing_type,
            price,
            currency = 'USD',
            bedrooms,
            bathrooms,
            area_sqft,
            address,
            city,
            state,
            zip_code,
            country = 'USA',
            year_built,
            parking_spaces = 0,
            furnished = false,
            pet_friendly = false,
            available_from,
            amenities = []
        } = req.body;

        // Insert property
        const [result] = await pool.execute(`
            INSERT INTO properties (
                title, description, property_type, listing_type, price, currency,
                bedrooms, bathrooms, area_sqft, address, city, state, zip_code, country,
                year_built, parking_spaces, furnished, pet_friendly, available_from, user_id
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [
            title, description, property_type, listing_type, price, currency,
            bedrooms, bathrooms, area_sqft, address, city, state, zip_code, country,
            year_built, parking_spaces, furnished, pet_friendly, available_from, req.user.id
        ]);

        const propertyId = result.insertId;

        // Add amenities if provided
        if (amenities.length > 0) {
            const amenityValues = amenities.map(amenityId => [propertyId, amenityId]);
            await pool.query(
                'INSERT INTO property_amenities (property_id, amenity_id) VALUES ?',
                [amenityValues]
            );
        }

        res.status(201).json({
            success: true,
            message: 'Property created successfully',
            data: { id: propertyId }
        });

    } catch (error) {
        console.error('Create property error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// Update property
const updateProperty = async (req, res) => {
    try {
        const { id } = req.params;
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                message: 'Validation errors',
                errors: errors.array()
            });
        }

        // Check if property exists and belongs to user
        const [properties] = await pool.execute(
            'SELECT user_id FROM properties WHERE id = ?',
            [id]
        );

        if (properties.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Property not found'
            });
        }

        if (properties[0].user_id !== req.user.id && req.user.user_type !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }

        const updateData = req.body;
        const allowedFields = [
            'title', 'description', 'property_type', 'listing_type', 'price',
            'currency', 'bedrooms', 'bathrooms', 'area_sqft', 'address', 'city',
            'state', 'zip_code', 'country', 'year_built', 'parking_spaces',
            'furnished', 'pet_friendly', 'available_from', 'status'
        ];

        const fieldsToUpdate = Object.keys(updateData).filter(key => allowedFields.includes(key));
        
        if (fieldsToUpdate.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'No valid fields to update'
            });
        }

        const setClause = fieldsToUpdate.map(field => `${field} = ?`).join(', ');
        const values = fieldsToUpdate.map(field => updateData[field]);
        values.push(id);

        await pool.execute(
            `UPDATE properties SET ${setClause} WHERE id = ?`,
            values
        );

        res.json({
            success: true,
            message: 'Property updated successfully'
        });

    } catch (error) {
        console.error('Update property error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// Delete property
const deleteProperty = async (req, res) => {
    try {
        const { id } = req.params;

        // Check if property exists and belongs to user
        const [properties] = await pool.execute(
            'SELECT user_id FROM properties WHERE id = ?',
            [id]
        );

        if (properties.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Property not found'
            });
        }

        if (properties[0].user_id !== req.user.id && req.user.user_type !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }

        await pool.execute('DELETE FROM properties WHERE id = ?', [id]);

        res.json({
            success: true,
            message: 'Property deleted successfully'
        });

    } catch (error) {
        console.error('Delete property error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// Get user's properties
const getUserProperties = async (req, res) => {
    try {
        const [properties] = await pool.execute(`
            SELECT p.*, 
                   (SELECT image_url FROM property_images WHERE property_id = p.id AND is_primary = 1 LIMIT 1) as primary_image
            FROM properties p
            WHERE p.user_id = ?
            ORDER BY p.created_at DESC
        `, [req.user.id]);

        res.json({
            success: true,
            data: properties
        });

    } catch (error) {
        console.error('Get user properties error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// Get all amenities
const getAllAmenities = async (req, res) => {
    try {
        const [amenities] = await pool.execute(
            'SELECT * FROM amenities ORDER BY category, name'
        );

        res.json({
            success: true,
            data: amenities
        });

    } catch (error) {
        console.error('Get amenities error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

module.exports = {
    getAllProperties,
    getFeaturedProperties,
    getPropertyById,
    createProperty,
    updateProperty,
    deleteProperty,
    getUserProperties,
    getAllAmenities
};
