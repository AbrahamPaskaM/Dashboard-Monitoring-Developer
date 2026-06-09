// controllers/standupController.js
const Standup = require('../models/standupModel');

exports.getAll = (req, res) => {
  const filters = {
    user_id:      req.query.user_id,
    sprint_id:    req.query.sprint_id,
    standup_date: req.query.standup_date,
  };

  Standup.findAll(filters, (err, results) => {
    if (err) return res.status(500).json({ message: 'Database error', error: err.message });
    res.json(results);
  });
};

exports.getById = (req, res) => {
  Standup.findById(req.params.id, (err, results) => {
    if (err) return res.status(500).json({ message: 'Database error', error: err.message });
    if (!results.length) return res.status(404).json({ message: 'Standup not found' });
    res.json(results[0]);
  });
};

exports.create = (req, res) => {
  const { sprint_id, standup_date, yesterday, today, blockers } = req.body;

  if (!standup_date) {
    return res.status(400).json({ message: 'standup_date is required' });
  }

  const data = {
    user_id: req.user.id, // dari JWT token
    sprint_id, standup_date, yesterday, today, blockers,
  };

  Standup.create(data, (err, result) => {
    if (err) {
      // Handle duplicate entry (unique_daily_standup constraint)
      if (err.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({ message: 'Standup for this date already exists' });
      }
      return res.status(500).json({ message: 'Database error', error: err.message });
    }
    res.status(201).json({ message: 'Standup created', id: result.insertId });
  });
};

exports.update = (req, res) => {
  Standup.update(req.params.id, req.body, (err, result) => {
    if (err) return res.status(500).json({ message: 'Database error', error: err.message });
    if (result.affectedRows === 0) return res.status(404).json({ message: 'Standup not found' });
    res.json({ message: 'Standup updated' });
  });
};

exports.delete = (req, res) => {
  Standup.delete(req.params.id, (err, result) => {
    if (err) return res.status(500).json({ message: 'Database error', error: err.message });
    if (result.affectedRows === 0) return res.status(404).json({ message: 'Standup not found' });
    res.json({ message: 'Standup deleted' });
  });
};
