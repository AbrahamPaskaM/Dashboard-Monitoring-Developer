// models/bugModel.js
const db = require('../config/db');

const BugModel = {
  findAll: (filters, callback) => {
    let sql = `
      SELECT b.*,
             u1.name AS reported_by_name,
             u2.name AS assigned_to_name,
             s.name  AS sprint_name
      FROM bugs b
      LEFT JOIN users   u1 ON b.reported_by = u1.id
      LEFT JOIN users   u2 ON b.assigned_to = u2.id
      LEFT JOIN sprints s  ON b.sprint_id   = s.id
      WHERE 1=1
    `;
    const params = [];

    if (filters.sprint_id)   { sql += ' AND b.sprint_id = ?';   params.push(filters.sprint_id); }
    if (filters.assigned_to) { sql += ' AND b.assigned_to = ?'; params.push(filters.assigned_to); }
    if (filters.status)      { sql += ' AND b.status = ?';      params.push(filters.status); }
    if (filters.severity)    { sql += ' AND b.severity = ?';    params.push(filters.severity); }

    sql += ' ORDER BY b.created_at DESC';
    db.query(sql, params, callback);
  },

  findById: (id, callback) => {
    const sql = `
      SELECT b.*,
             u1.name AS reported_by_name,
             u2.name AS assigned_to_name,
             s.name  AS sprint_name
      FROM bugs b
      LEFT JOIN users   u1 ON b.reported_by = u1.id
      LEFT JOIN users   u2 ON b.assigned_to = u2.id
      LEFT JOIN sprints s  ON b.sprint_id   = s.id
      WHERE b.id = ?
    `;
    db.query(sql, [id], callback);
  },

  create: (data, callback) => {
    const sql = `
      INSERT INTO bugs (title, description, sprint_id, reported_by, assigned_to, status, severity)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `;
    const params = [
      data.title,
      data.description || null,
      data.sprint_id || null,
      data.reported_by,
      data.assigned_to || null,
      data.status || 'open',
      data.severity || 'medium',
    ];
    db.query(sql, params, callback);
  },

  update: (id, data, callback) => {
    const fields = [];
    const params = [];

    if (data.title !== undefined)       { fields.push('title = ?');       params.push(data.title); }
    if (data.description !== undefined) { fields.push('description = ?'); params.push(data.description); }
    if (data.sprint_id !== undefined)   { fields.push('sprint_id = ?');   params.push(data.sprint_id); }
    if (data.assigned_to !== undefined) { fields.push('assigned_to = ?'); params.push(data.assigned_to); }
    if (data.severity !== undefined)    { fields.push('severity = ?');    params.push(data.severity); }

    if (data.status !== undefined) {
      fields.push('status = ?');
      params.push(data.status);
      // Auto-increment reopen_count when status changes to 'reopened'
      if (data.status === 'reopened') {
        fields.push('reopen_count = reopen_count + 1');
      }
    }

    if (!fields.length) {
      return callback(new Error('No fields to update'));
    }

    params.push(id);
    const sql = `UPDATE bugs SET ${fields.join(', ')} WHERE id = ?`;
    db.query(sql, params, callback);
  },

  delete: (id, callback) => {
    db.query('DELETE FROM bugs WHERE id = ?', [id], callback);
  },

  // --- Bug History ---
  getHistory: (bugId, callback) => {
    const sql = `
      SELECT bh.*, u.name AS changed_by_name
      FROM bug_history bh
      LEFT JOIN users u ON bh.changed_by = u.id
      WHERE bh.bug_id = ?
      ORDER BY bh.created_at ASC
    `;
    db.query(sql, [bugId], callback);
  },

  addHistory: (data, callback) => {
    const sql = `
      INSERT INTO bug_history (bug_id, previous_status, new_status, changed_by, notes)
      VALUES (?, ?, ?, ?, ?)
    `;
    const params = [
      data.bug_id,
      data.previous_status || null,
      data.new_status,
      data.changed_by,
      data.notes || null,
    ];
    db.query(sql, params, callback);
  },
};

module.exports = BugModel;
