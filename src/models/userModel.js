// models/userModel.js
const db = require('../config/db');

const UserModel = {
  findAll: (callback) => {
    const sql = `
      SELECT u.id, u.name, u.email, u.role_id, r.name AS role_name,
             u.avatar_url, u.is_active, u.created_at, u.updated_at
      FROM users u
      JOIN roles r ON u.role_id = r.id
      ORDER BY u.name ASC
    `;
    db.query(sql, callback);
  },

  findById: (id, callback) => {
    const sql = `
      SELECT u.id, u.name, u.email, u.role_id, r.name AS role_name,
             u.avatar_url, u.is_active, u.created_at, u.updated_at
      FROM users u
      JOIN roles r ON u.role_id = r.id
      WHERE u.id = ?
    `;
    db.query(sql, [id], callback);
  },

  update: (id, data, callback) => {
    const fields = [];
    const params = [];

    if (data.name !== undefined)       { fields.push('name = ?');       params.push(data.name); }
    if (data.email !== undefined)      { fields.push('email = ?');      params.push(data.email); }
    if (data.avatar_url !== undefined) { fields.push('avatar_url = ?'); params.push(data.avatar_url); }
    if (data.is_active !== undefined)  { fields.push('is_active = ?');  params.push(data.is_active); }
    if (data.role_id !== undefined)    { fields.push('role_id = ?');    params.push(data.role_id); }

    if (!fields.length) {
      return callback(new Error('No fields to update'));
    }

    params.push(id);
    const sql = `UPDATE users SET ${fields.join(', ')} WHERE id = ?`;
    db.query(sql, params, callback);
  },

  delete: (id, callback) => {
    // Soft delete — set is_active = 0
    db.query('UPDATE users SET is_active = 0 WHERE id = ?', [id], callback);
  },
};

module.exports = UserModel;
