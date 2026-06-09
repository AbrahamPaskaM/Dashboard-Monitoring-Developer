// models/sprintModel.js
const db = require('../config/db');

const SprintModel = {
  findAll: (callback) => {
    const sql = `
      SELECT s.*, u.name AS created_by_name,
             COALESCE(SUM(CASE WHEN t.status = 'done' THEN t.story_points ELSE 0 END), 0) AS computed_actual,
             COUNT(t.id) AS total_tasks,
             SUM(CASE WHEN t.status = 'done' THEN 1 ELSE 0 END) AS completed_tasks
      FROM sprints s
      LEFT JOIN users u ON s.created_by = u.id
      LEFT JOIN tasks t ON t.sprint_id = s.id
      GROUP BY s.id
      ORDER BY s.created_at DESC
    `;
    db.query(sql, callback);
  },

  findByName: (name, callback) => {
    db.query('SELECT id, name FROM sprints WHERE name = ?', [name], callback);
  },

  findById: (id, callback) => {
    const sql = `
      SELECT s.*, u.name AS created_by_name
      FROM sprints s
      LEFT JOIN users u ON s.created_by = u.id
      WHERE s.id = ?
    `;
    db.query(sql, [id], callback);
  },

  create: (data, callback) => {
    const sql = `
      INSERT INTO sprints (name, goal, start_date, end_date, status, velocity_planned, created_by)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `;
    const params = [
      data.name,
      data.goal || null,
      data.start_date,
      data.end_date,
      data.status || 'planning',
      data.velocity_planned || 0,
      data.created_by,
    ];
    db.query(sql, params, callback);
  },

  update: (id, data, callback) => {
    const fields = [];
    const params = [];

    if (data.name !== undefined)             { fields.push('name = ?');             params.push(data.name); }
    if (data.goal !== undefined)             { fields.push('goal = ?');             params.push(data.goal); }
    if (data.start_date !== undefined)       { fields.push('start_date = ?');       params.push(data.start_date); }
    if (data.end_date !== undefined)         { fields.push('end_date = ?');         params.push(data.end_date); }
    if (data.status !== undefined)           { fields.push('status = ?');           params.push(data.status); }
    if (data.velocity_planned !== undefined) { fields.push('velocity_planned = ?'); params.push(data.velocity_planned); }
    if (data.velocity_actual !== undefined)  { fields.push('velocity_actual = ?');  params.push(data.velocity_actual); }

    if (!fields.length) {
      return callback(new Error('No fields to update'));
    }

    params.push(id);
    const sql = `UPDATE sprints SET ${fields.join(', ')} WHERE id = ?`;
    db.query(sql, params, callback);
  },

  delete: (id, callback) => {
    db.query('DELETE FROM sprints WHERE id = ?', [id], callback);
  },
};

module.exports = SprintModel;
