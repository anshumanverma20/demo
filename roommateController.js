const { pool } = require('../config/database');
const { validationResult } = require('express-validator');

// Create roommate search listing
const createRoommateSearch = async (req, res) => {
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
            budget_min,
            budget_max,
            preferred_location,
            move_in_date,
            gender_preference = 'any',
            age_range_min,
            age_range_max,
            lifestyle_preferences
        } = req.body;

        // Insert roommate search
        const [result] = await pool.execute(`
            INSERT INTO roommate_searches (
                user_id, title, description, budget_min, budget_max, preferred_location,
                move_in_date, gender_preference, age_range_min, age_range_max, lifestyle_preferences
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [
            req.user.id, title, description, budget_min, budget_max, preferred_location,
            move_in_date, gender_preference, age_range_min, age_range_max, lifestyle_preferences
        ]);

        res.status(201).json({
            success: true,
            message: 'Roommate search created successfully',
            data: { id: result.insertId }
        });

    } catch (error) {
        console.error('Create roommate search error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// Get all roommate searches
const getAllRoommateSearches = async (req, res) => {
    try {
        const {
            page = 1,
            limit = 12,
            location,
            budget_min,
            budget_max,
            gender_preference
        } = req.query;

        let query = `
            SELECT rs.*, u.first_name, u.last_name, u.email
            FROM roommate_searches rs
            LEFT JOIN users u ON rs.user_id = u.id
            WHERE rs.is_active = 1
        `;
        
        const queryParams = [];

        // Apply filters
        if (location) {
            query += ' AND rs.preferred_location LIKE ?';
            queryParams.push(`%${location}%`);
        }

        if (budget_min) {
            query += ' AND rs.budget_max >= ?';
            queryParams.push(budget_min);
        }

        if (budget_max) {
            query += ' AND rs.budget_min <= ?';
            queryParams.push(budget_max);
        }

        if (gender_preference && gender_preference !== 'any') {
            query += ' AND (rs.gender_preference = ? OR rs.gender_preference = "any")';
            queryParams.push(gender_preference);
        }

        // Add ordering and pagination
        query += ' ORDER BY rs.created_at DESC';
        query += ' LIMIT ? OFFSET ?';
        
        const offset = (page - 1) * limit;
        queryParams.push(parseInt(limit), offset);

        const [searches] = await pool.execute(query, queryParams);

        // Get total count for pagination
        let countQuery = 'SELECT COUNT(*) as total FROM roommate_searches WHERE is_active = 1';
        const countParams = [];

        if (location) {
            countQuery += ' AND preferred_location LIKE ?';
            countParams.push(`%${location}%`);
        }

        if (budget_min) {
            countQuery += ' AND budget_max >= ?';
            countParams.push(budget_min);
        }

        if (budget_max) {
            countQuery += ' AND budget_min <= ?';
            countParams.push(budget_max);
        }

        const [countResult] = await pool.execute(countQuery, countParams);
        const total = countResult[0].total;

        res.json({
            success: true,
            data: {
                searches,
                pagination: {
                    currentPage: parseInt(page),
                    totalPages: Math.ceil(total / limit),
                    totalItems: total,
                    itemsPerPage: parseInt(limit)
                }
            }
        });

    } catch (error) {
        console.error('Get roommate searches error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// Get single roommate search by ID
const getRoommateSearchById = async (req, res) => {
    try {
        const { id } = req.params;

        const [searches] = await pool.execute(`
            SELECT rs.*, u.first_name, u.last_name, u.email, u.phone
            FROM roommate_searches rs
            LEFT JOIN users u ON rs.user_id = u.id
            WHERE rs.id = ? AND rs.is_active = 1
        `, [id]);

        if (searches.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Roommate search not found'
            });
        }

        res.json({
            success: true,
            data: searches[0]
        });

    } catch (error) {
        console.error('Get roommate search error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// Update roommate search
const updateRoommateSearch = async (req, res) => {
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

        // Check if search exists and belongs to user
        const [searches] = await pool.execute(
            'SELECT user_id FROM roommate_searches WHERE id = ?',
            [id]
        );

        if (searches.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Roommate search not found'
            });
        }

        if (searches[0].user_id !== req.user.id) {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }

        const updateData = req.body;
        const allowedFields = [
            'title', 'description', 'budget_min', 'budget_max', 'preferred_location',
            'move_in_date', 'gender_preference', 'age_range_min', 'age_range_max',
            'lifestyle_preferences', 'is_active'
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
            `UPDATE roommate_searches SET ${setClause} WHERE id = ?`,
            values
        );

        res.json({
            success: true,
            message: 'Roommate search updated successfully'
        });

    } catch (error) {
        console.error('Update roommate search error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// Delete roommate search
const deleteRoommateSearch = async (req, res) => {
    try {
        const { id } = req.params;

        // Check if search exists and belongs to user
        const [searches] = await pool.execute(
            'SELECT user_id FROM roommate_searches WHERE id = ?',
            [id]
        );

        if (searches.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Roommate search not found'
            });
        }

        if (searches[0].user_id !== req.user.id) {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }

        await pool.execute('DELETE FROM roommate_searches WHERE id = ?', [id]);

        res.json({
            success: true,
            message: 'Roommate search deleted successfully'
        });

    } catch (error) {
        console.error('Delete roommate search error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// Get user's roommate searches
const getUserRoommateSearches = async (req, res) => {
    try {
        const [searches] = await pool.execute(
            'SELECT * FROM roommate_searches WHERE user_id = ? ORDER BY created_at DESC',
            [req.user.id]
        );

        res.json({
            success: true,
            data: searches
        });

    } catch (error) {
        console.error('Get user roommate searches error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

module.exports = {
    createRoommateSearch,
    getAllRoommateSearches,
    getRoommateSearchById,
    updateRoommateSearch,
    deleteRoommateSearch,
    getUserRoommateSearches
};
