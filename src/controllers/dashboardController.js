// controllers/dashboardController.js
const Dashboard = require('../models/dashboardModel');

/**
 * GET /api/dashboard/overview
 * Ringkasan keseluruhan: total user, task, bug, sprint aktif, standup hari ini
 */
exports.getOverview = (req, res) => {
  Dashboard.getOverview((err, results) => {
    if (err) return res.status(500).json({ message: 'Database error', error: err.message });
    res.json(results[0] || {});
  });
};

/**
 * GET /api/dashboard/velocity
 * Data velocity per sprint (planned vs actual story points)
 */
exports.getVelocity = (req, res) => {
  Dashboard.getVelocity((err, results) => {
    if (err) return res.status(500).json({ message: 'Database error', error: err.message });
    res.json(results);
  });
};

/**
 * GET /api/dashboard/cycle-time?sprint_id=
 * Rata-rata waktu penyelesaian task per sprint (dalam jam)
 */
exports.getCycleTime = (req, res) => {
  const filters = { sprint_id: req.query.sprint_id };
  Dashboard.getCycleTime(filters, (err, results) => {
    if (err) return res.status(500).json({ message: 'Database error', error: err.message });
    res.json(results);
  });
};

/**
 * GET /api/dashboard/bug-reopen-rate?sprint_id=
 * Persentase bug yang pernah di-reopen per sprint
 */
exports.getBugReopenRate = (req, res) => {
  const filters = { sprint_id: req.query.sprint_id };
  Dashboard.getBugReopenRate(filters, (err, results) => {
    if (err) return res.status(500).json({ message: 'Database error', error: err.message });
    res.json(results);
  });
};

/**
 * GET /api/dashboard/task-distribution?sprint_id=
 * Distribusi task per status (untuk pie/donut chart)
 */
exports.getTaskDistribution = (req, res) => {
  Dashboard.getTaskDistribution(req.query.sprint_id, (err, results) => {
    if (err) return res.status(500).json({ message: 'Database error', error: err.message });
    res.json(results);
  });
};

/**
 * GET /api/dashboard/team-workload?sprint_id=
 * Workload per developer (task & bug counts)
 */
exports.getTeamWorkload = (req, res) => {
  Dashboard.getTeamWorkload(req.query.sprint_id, (err, results) => {
    if (err) return res.status(500).json({ message: 'Database error', error: err.message });
    res.json(results);
  });
};
