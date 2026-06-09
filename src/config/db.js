const mysql = require('mysql2');

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASS,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
});

/**
 * Verify that a connection can be obtained from the pool.
 * Called by the server entry point to ensure the database is reachable
 * before the HTTP server starts listening.
 */
const testConnection = async () => {
  const connection = await pool.promise().getConnection();
  connection.release();
};

// Export pool directly so controllers can call db.query(...)
// Also attach testConnection as a named property for app.js
module.exports = pool;
module.exports.testConnection = testConnection;