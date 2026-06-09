// routes/dashboardRoutes.js
const express = require('express');
const router = express.Router();
const auth = require('../middlewares/authMiddleware');
const dashboard = require('../controllers/dashboardController');

// Semua endpoint dashboard memerlukan autentikasi
router.use(auth);

router.get('/overview',          dashboard.getOverview);
router.get('/velocity',          dashboard.getVelocity);
router.get('/cycle-time',        dashboard.getCycleTime);
router.get('/bug-reopen-rate',   dashboard.getBugReopenRate);
router.get('/task-distribution', dashboard.getTaskDistribution);
router.get('/team-workload',     dashboard.getTeamWorkload);

module.exports = router;
