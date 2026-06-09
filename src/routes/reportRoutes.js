// routes/reportRoutes.js
const express = require('express');
const router = express.Router();
const auth = require('../middlewares/authMiddleware');
const report = require('../controllers/reportController');

// Semua endpoint report memerlukan autentikasi
router.use(auth);

// Generate PDF report on-the-fly
router.post('/pdf', report.generatePDF);

module.exports = router;
