// models/standupModel.js
const db = require('../config/db');

const StandupModel = {
  findAll: (filters, callback) => {
    let sql = `
      SELECT ds.*,
             u.name AS user_name,
             s.name AS sprint_name
      FROM daily_standups ds
      LEFT JOIN users   u ON ds.user_id   = u.id
      LEFT JOIN sprints s ON ds.sprint_id = s.id
      WHERE 1=1
    `;
    const params = [];

    if (filters.user_id)      { sql += ' AND ds.user_id = ?';      params.push(filters.user_id); }
    if (filters.sprint_id)    { sql += ' AND ds.sprint_id = ?';    params.push(filters.sprint_id); }
    if (filters.standup_date) { sql += ' AND ds.standup_date = ?'; params.push(filters.standup_date); }

    sql += ' ORDER BY ds.standup_date DESC, ds.created_at DESC';
    db.query(sql, params, callback);
  },

  findById: (id, callback) => {
    const sql = `
      SELECT ds.*,
             u.name AS user_name,
             s.name AS sprint_name
      FROM daily_standups ds
      LEFT JOIN users   u ON ds.user_id   = u.id
      LEFT JOIN sprints s ON ds.sprint_id = s.id
      WHERE ds.id = ?
    `;
    db.query(sql, [id], callback);
  },

  create: (data, callback) => {
    const sql = `
      INSERT INTO daily_standups (user_id, sprint_id, standup_date, yesterday, today, blockers)
      VALUES (?, ?, ?, ?, ?, ?)
    `;
    const params = [
      data.user_id,
      data.sprint_id || null,
      data.standup_date,
      data.yesterday || null,
      data.today || null,
      data.blockers || null,
    ];
    db.query(sql, params, callback);
  },

  update: (id, data, callback) => {
    const fields = [];
    const params = [];

    if (data.sprint_id !== undefined)    { fields.push('sprint_id = ?');    params.push(data.sprint_id); }
    if (data.standup_date !== undefined) { fields.push('standup_date = ?'); params.push(data.standup_date); }
    if (data.yesterday !== undefined)    { fields.push('yesterday = ?');    params.push(data.yesterday); }
    if (data.today !== undefined)        { fields.push('today = ?');        params.push(data.today); }
    if (data.blockers !== undefined)     { fields.push('blockers = ?');     params.push(data.blockers); }

    if (!fields.length) {
      return callback(new Error('No fields to update'));
    }

    params.push(id);
    const sql = `UPDATE daily_standups SET ${fields.join(', ')} WHERE id = ?`;
    db.query(sql, params, callback);
  },

  delete: (id, callback) => {
    db.query('DELETE FROM daily_standups WHERE id = ?', [id], callback);
  },
};

module.exports = StandupModel;
