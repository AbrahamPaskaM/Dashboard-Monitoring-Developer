// middlewares/errorHandler.js
// Global error handler — tangkap semua error yang tidak tertangani di controller

module.exports = (err, req, res, _next) => {
  console.error('❌ Unhandled Error:', err.stack || err.message);

  // Mongoose/MySQL duplicate key
  if (err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({
      message: 'Duplicate entry',
      error: err.message,
    });
  }

  // MySQL foreign key constraint
  if (err.code === 'ER_NO_REFERENCED_ROW_2' || err.code === 'ER_ROW_IS_REFERENCED_2') {
    return res.status(400).json({
      message: 'Foreign key constraint failed',
      error: err.message,
    });
  }

  // JSON parse error
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      message: 'Invalid JSON in request body',
    });
  }

  // Default 500
  res.status(err.status || 500).json({
    message: err.message || 'Internal server error',
  });
};
