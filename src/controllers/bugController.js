// controllers/bugController.js
const Bug = require('../models/bugModel');

exports.getAll = (req, res) => {
  const filters = {
    sprint_id:   req.query.sprint_id,
    assigned_to: req.query.assigned_to,
    status:      req.query.status,
    severity:    req.query.severity,
  };

  Bug.findAll(filters, (err, results) => {
    if (err) return res.status(500).json({ message: 'Database error', error: err.message });
    res.json(results);
  });
};

exports.getById = (req, res) => {
  Bug.findById(req.params.id, (err, results) => {
    if (err) return res.status(500).json({ message: 'Database error', error: err.message });
    if (!results.length) return res.status(404).json({ message: 'Bug not found' });
    res.json(results[0]);
  });
};

exports.create = (req, res) => {
  const { title, description, sprint_id, assigned_to, severity } = req.body;

  if (!title) {
    return res.status(400).json({ message: 'title is required' });
  }

  const data = {
    title, description, sprint_id, assigned_to, severity,
    reported_by: req.user.id,
  };

  Bug.create(data, (err, result) => {
    if (err) return res.status(500).json({ message: 'Database error', error: err.message });

    // Also insert initial history entry
    Bug.addHistory({
      bug_id: result.insertId,
      previous_status: null,
      new_status: 'open',
      changed_by: req.user.id,
      notes: 'Bug created',
    }, () => {}); // fire-and-forget

    res.status(201).json({ message: 'Bug created', id: result.insertId });
  });
};

exports.update = (req, res) => {
  const bugId = req.params.id;

  // Get current bug to track status change in history
  Bug.findById(bugId, (err, results) => {
    if (err) return res.status(500).json({ message: 'Database error', error: err.message });
    if (!results.length) return res.status(404).json({ message: 'Bug not found' });

    const currentBug = results[0];

    Bug.update(bugId, req.body, (err, result) => {
      if (err) return res.status(500).json({ message: 'Database error', error: err.message });

      // Log status change to bug_history
      if (req.body.status && req.body.status !== currentBug.status) {
        Bug.addHistory({
          bug_id: bugId,
          previous_status: currentBug.status,
          new_status: req.body.status,
          changed_by: req.user.id,
          notes: req.body.notes || null,
        }, () => {}); // fire-and-forget
      }

      res.json({ message: 'Bug updated' });
    });
  });
};

exports.delete = (req, res) => {
  Bug.delete(req.params.id, (err, result) => {
    if (err) return res.status(500).json({ message: 'Database error', error: err.message });
    if (result.affectedRows === 0) return res.status(404).json({ message: 'Bug not found' });
    res.json({ message: 'Bug deleted' });
  });
};

// --- Bug History ---
exports.getHistory = (req, res) => {
  Bug.getHistory(req.params.id, (err, results) => {
    if (err) return res.status(500).json({ message: 'Database error', error: err.message });
    res.json(results);
  });
};
