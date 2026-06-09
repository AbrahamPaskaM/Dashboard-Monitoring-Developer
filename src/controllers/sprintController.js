// controllers/sprintController.js
const Sprint = require('../models/sprintModel');

exports.getAll = (req, res) => {
  Sprint.findAll((err, results) => {
    if (err) return res.status(500).json({ message: 'Database error', error: err.message });
    res.json(results);
  });
};

exports.getById = (req, res) => {
  Sprint.findById(req.params.id, (err, results) => {
    if (err) return res.status(500).json({ message: 'Database error', error: err.message });
    if (!results.length) return res.status(404).json({ message: 'Sprint not found' });
    res.json(results[0]);
  });
};

exports.create = (req, res) => {
  const { name, goal, start_date, end_date, status, velocity_planned } = req.body;

  if (!name || !start_date || !end_date) {
    return res.status(400).json({ message: 'name, start_date, and end_date are required' });
  }

  // Validasi: cek apakah nama sprint sudah ada
  Sprint.findByName(name, (err, existing) => {
    if (err) return res.status(500).json({ message: 'Database error', error: err.message });
    if (existing.length > 0) {
      return res.status(400).json({ message: `Sprint dengan nama "${name}" sudah ada. Gunakan nama yang berbeda.` });
    }

    const data = { name, goal, start_date, end_date, status, velocity_planned, created_by: req.user.id };

    Sprint.create(data, (err, result) => {
      if (err) return res.status(500).json({ message: 'Database error', error: err.message });
      res.status(201).json({ message: 'Sprint created', id: result.insertId });
    });
  });
};

exports.update = (req, res) => {
  const sprintId = req.params.id;

  // Jika ada perubahan nama, validasi keunikan
  if (req.body.name) {
    Sprint.findByName(req.body.name, (err, existing) => {
      if (err) return res.status(500).json({ message: 'Database error', error: err.message });
      // Izinkan jika sprint yang ditemukan adalah sprint ini sendiri
      if (existing.length > 0 && existing[0].id !== parseInt(sprintId)) {
        return res.status(400).json({ message: `Sprint dengan nama "${req.body.name}" sudah ada. Gunakan nama yang berbeda.` });
      }
      doUpdate();
    });
  } else {
    doUpdate();
  }

  function doUpdate() {
    Sprint.update(sprintId, req.body, (err, result) => {
      if (err) return res.status(500).json({ message: 'Database error', error: err.message });
      if (result.affectedRows === 0) return res.status(404).json({ message: 'Sprint not found' });
      res.json({ message: 'Sprint updated' });
    });
  }
};

exports.delete = (req, res) => {
  Sprint.delete(req.params.id, (err, result) => {
    if (err) return res.status(500).json({ message: 'Database error', error: err.message });
    if (result.affectedRows === 0) return res.status(404).json({ message: 'Sprint not found' });
    res.json({ message: 'Sprint deleted' });
  });
};
