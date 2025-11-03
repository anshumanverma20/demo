const { pool } = require('../config/database');
const { validationResult } = require('express-validator');

// Submit inquiry/contact form
const submitInquiry = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                message: 'Validation errors',
                errors: errors.array()
            });
        }

        const { property_id, name, email, phone, message, inquiry_type = 'general' } = req.body;

        // Insert inquiry
        const [result] = await pool.execute(`
            INSERT INTO inquiries (property_id, name, email, phone, message, inquiry_type)
            VALUES (?, ?, ?, ?, ?, ?)
        `, [property_id || null, name, email, phone, message, inquiry_type]);

        res.status(201).json({
            success: true,
            message: 'Inquiry submitted successfully',
            data: { id: result.insertId }
        });

    } catch (error) {
        console.error('Submit inquiry error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// Get all inquiries (admin only)
const getAllInquiries = async (req, res) => {
    try {
        const { page = 1, limit = 20, status } = req.query;

        let query = `
            SELECT i.*, p.title as property_title
            FROM inquiries i
            LEFT JOIN properties p ON i.property_id = p.id
        `;
        
        const queryParams = [];
        const whereConditions = [];

        if (status) {
            whereConditions.push('i.status = ?');
            queryParams.push(status);
        }

        if (whereConditions.length > 0) {
            query += ' WHERE ' + whereConditions.join(' AND ');
        }

        query += ' ORDER BY i.created_at DESC';
        query += ' LIMIT ? OFFSET ?';
        
        const offset = (page - 1) * limit;
        queryParams.push(parseInt(limit), offset);

        const [inquiries] = await pool.execute(query, queryParams);

        // Get total count
        let countQuery = 'SELECT COUNT(*) as total FROM inquiries';
        const countParams = [];

        if (status) {
            countQuery += ' WHERE status = ?';
            countParams.push(status);
        }

        const [countResult] = await pool.execute(countQuery, countParams);
        const total = countResult[0].total;

        res.json({
            success: true,
            data: {
                inquiries,
                pagination: {
                    currentPage: parseInt(page),
                    totalPages: Math.ceil(total / limit),
                    totalItems: total,
                    itemsPerPage: parseInt(limit)
                }
            }
        });

    } catch (error) {
        console.error('Get inquiries error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// Update inquiry status
const updateInquiryStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        const validStatuses = ['new', 'read', 'replied', 'closed'];
        if (!validStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid status'
            });
        }

        const [result] = await pool.execute(
            'UPDATE inquiries SET status = ? WHERE id = ?',
            [status, id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: 'Inquiry not found'
            });
        }

        res.json({
            success: true,
            message: 'Inquiry status updated successfully'
        });

    } catch (error) {
        console.error('Update inquiry status error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// Get inquiry statistics
const getInquiryStats = async (req, res) => {
    try {
        const [stats] = await pool.execute(`
            SELECT 
                COUNT(*) as total,
                SUM(CASE WHEN status = 'new' THEN 1 ELSE 0 END) as new_inquiries,
                SUM(CASE WHEN status = 'read' THEN 1 ELSE 0 END) as read_inquiries,
                SUM(CASE WHEN status = 'replied' THEN 1 ELSE 0 END) as replied_inquiries,
                SUM(CASE WHEN status = 'closed' THEN 1 ELSE 0 END) as closed_inquiries,
                SUM(CASE WHEN inquiry_type = 'property' THEN 1 ELSE 0 END) as property_inquiries,
                SUM(CASE WHEN inquiry_type = 'roommate' THEN 1 ELSE 0 END) as roommate_inquiries,
                SUM(CASE WHEN inquiry_type = 'general' THEN 1 ELSE 0 END) as general_inquiries
            FROM inquiries
        `);

        res.json({
            success: true,
            data: stats[0]
        });

    } catch (error) {
        console.error('Get inquiry stats error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

module.exports = {
    submitInquiry,
    getAllInquiries,
    updateInquiryStatus,
    getInquiryStats
};
