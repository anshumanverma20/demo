const mysql = require('mysql2/promise');
require('dotenv').config();

const isMock = String(process.env.MOCK_MODE).toLowerCase() === 'true';

const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'homes_by_homies',
    port: process.env.DB_PORT || 3306,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    acquireTimeout: 60000,
    timeout: 60000,
    reconnect: true
};

// Create connection pool (skipped in mock mode)
const pool = isMock ? null : mysql.createPool(dbConfig);

// Test database connection
const testConnection = async () => {
    if (isMock) {
        console.log('🧪 MOCK_MODE enabled: skipping database connection test.');
        return;
    }
    try {
        const connection = await pool.getConnection();
        console.log('✅ Database connected successfully!');
        connection.release();
    } catch (error) {
        console.error('❌ Database connection failed:', error.message);
        process.exit(1);
    }
};

module.exports = {
    pool,
    testConnection
};
