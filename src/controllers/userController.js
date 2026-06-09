// controllers/userController.js
const User = require('../models/userModel');

/**
 * GET /api/users
 * Daftar semua user (tanpa password)
 */
exports.getAll = (req, res) => {
  User.findAll((err, results) => {
    if (err) return res.status(500).json({ message: 'Database error', error: err.message });
    res.json(results);
  });
};

/**
 * GET /api/users/me
 * Profil user yang sedang login (dari JWT)
 */
exports.getProfile = (req, res) => {
  User.findById(req.user.id, (err, results) => {
    if (err) return res.status(500).json({ message: 'Database error', error: err.message });
    if (!results.length) return res.status(404).json({ message: 'User not found' });
    res.json(results[0]);
  });
};

/**
 * GET /api/users/:id
 * Detail user by ID
 */
exports.getById = (req, res) => {
  User.findById(req.params.id, (err, results) => {
    if (err) return res.status(500).json({ message: 'Database error', error: err.message });
    if (!results.length) return res.status(404).json({ message: 'User not found' });
    res.json(results[0]);
  });
};

/**
 * PUT /api/users/:id
 * Update user (tech_lead only, atau user update profil sendiri)
 */
exports.update = (req, res) => {
  const targetId = parseInt(req.params.id, 10);

  // User biasa hanya bisa update diri sendiri
  if (req.user.role_name !== 'tech_lead' && req.user.id !== targetId) {
    return res.status(403).json({ message: 'Forbidden: you can only update your own profile' });
  }

  // Hanya tech_lead yang bisa ubah role_id dan is_active
  if (req.user.role_name !== 'tech_lead') {
    delete req.body.role_id;
    delete req.body.is_active;
  }

  // Jangan biarkan password diubah lewat endpoint ini
  delete req.body.password;

  User.update(targetId, req.body, (err, result) => {
    if (err) return res.status(500).json({ message: 'Database error', error: err.message });
    if (result.affectedRows === 0) return res.status(404).json({ message: 'User not found' });
    res.json({ message: 'User updated' });
  });
};

/**
 * DELETE /api/users/:id
 * Soft-delete user (set is_active = 0) — tech_lead only
 */
exports.delete = (req, res) => {
  User.delete(req.params.id, (err, result) => {
    if (err) return res.status(500).json({ message: 'Database error', error: err.message });
    if (result.affectedRows === 0) return res.status(404).json({ message: 'User not found' });
    res.json({ message: 'User deactivated' });
  });
};

/**
 * PUT /api/users/:id/role
 * Update role user — tech_lead only
 * Body: { role_id: 1|2|3 }
 */
exports.updateRole = (req, res) => {
  const targetId = parseInt(req.params.id, 10);
  const { role_id } = req.body;

  // Validasi role_id
  if (!role_id || ![1, 2, 3].includes(Number(role_id))) {
    return res.status(400).json({
      message: 'role_id harus 1 (tech_lead), 2 (developer), atau 3 (product_owner)'
    });
  }

  // Tech Lead tidak bisa mengubah role sendiri (mencegah kehilangan akses)
  if (req.user.id === targetId) {
    return res.status(403).json({
      message: 'Anda tidak dapat mengubah role sendiri'
    });
  }

  User.update(targetId, { role_id: Number(role_id) }, (err, result) => {
    if (err) return res.status(500).json({ message: 'Database error', error: err.message });
    if (result.affectedRows === 0) return res.status(404).json({ message: 'User not found' });

    // Ambil data user yang sudah diupdate
    User.findById(targetId, (err2, rows) => {
      if (err2 || !rows.length) {
        return res.json({ message: 'Role berhasil diubah' });
      }
      res.json({
        message: 'Role berhasil diubah',
        user: rows[0]
      });
    });
  });
};
