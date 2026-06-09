// controllers/taskController.js
const Task = require('../models/taskModel');

exports.getAll = (req, res) => {
  const filters = {
    sprint_id:   req.query.sprint_id,
    assigned_to: req.query.assigned_to,
    status:      req.query.status,
    priority:    req.query.priority,
  };

  Task.findAll(filters, (err, results) => {
    if (err) return res.status(500).json({ message: 'Database error', error: err.message });
    res.json(results);
  });
};

exports.getById = (req, res) => {
  Task.findById(req.params.id, (err, results) => {
    if (err) return res.status(500).json({ message: 'Database error', error: err.message });
    if (!results.length) return res.status(404).json({ message: 'Task not found' });
    res.json(results[0]);
  });
};

exports.create = (req, res) => {
  const { title, description, sprint_id, assigned_to, status, priority, story_points } = req.body;

  if (!title) {
    return res.status(400).json({ message: 'title is required' });
  }

  const data = { title, description, sprint_id, assigned_to, status, priority, story_points, created_by: req.user.id };

  Task.create(data, (err, result) => {
    if (err) return res.status(500).json({ message: 'Database error', error: err.message });
    res.status(201).json({ message: 'Task created', id: result.insertId });
  });
};

exports.update = (req, res) => {
  Task.update(req.params.id, req.body, (err, result) => {
    if (err) return res.status(500).json({ message: 'Database error', error: err.message });
    if (result.affectedRows === 0) return res.status(404).json({ message: 'Task not found' });
    res.json({ message: 'Task updated' });
  });
};

exports.delete = (req, res) => {
  Task.delete(req.params.id, (err, result) => {
    if (err) return res.status(500).json({ message: 'Database error', error: err.message });
    if (result.affectedRows === 0) return res.status(404).json({ message: 'Task not found' });
    res.json({ message: 'Task deleted' });
  });
};
