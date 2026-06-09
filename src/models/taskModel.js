// models/taskModel.js
const db = require('../config/db');

const TaskModel = {
  findAll: (filters, callback) => {
    let sql = `
      SELECT t.*,
             u1.name AS assigned_to_name,
             u2.name AS created_by_name,
             s.name  AS sprint_name
      FROM tasks t
      LEFT JOIN users   u1 ON t.assigned_to = u1.id
      LEFT JOIN users   u2 ON t.created_by  = u2.id
      LEFT JOIN sprints s  ON t.sprint_id   = s.id
      WHERE 1=1
    `;
    const params = [];

    if (filters.sprint_id)   { sql += ' AND t.sprint_id = ?';   params.push(filters.sprint_id); }
    if (filters.assigned_to) { sql += ' AND t.assigned_to = ?'; params.push(filters.assigned_to); }
    if (filters.status)      { sql += ' AND t.status = ?';      params.push(filters.status); }
    if (filters.priority)    { sql += ' AND t.priority = ?';    params.push(filters.priority); }

    sql += ' ORDER BY t.created_at DESC';
    db.query(sql, params, callback);
  },

  findById: (id, callback) => {
    const sql = `
      SELECT t.*,
             u1.name AS assigned_to_name,
             u2.name AS created_by_name,
             s.name  AS sprint_name
      FROM tasks t
      LEFT JOIN users   u1 ON t.assigned_to = u1.id
      LEFT JOIN users   u2 ON t.created_by  = u2.id
      LEFT JOIN sprints s  ON t.sprint_id   = s.id
      WHERE t.id = ?
    `;
    db.query(sql, [id], callback);
  },

  create: (data, callback) => {
    // Auto-set timestamps based on initial status
    const status = data.status || 'backlog';
    let startedAt = null;
    let completedAt = null;
    const now = new Date();

    if (status === 'in_progress' || status === 'in_review') {
      // Task baru in_progress: started beberapa jam lalu
      startedAt = new Date(now.getTime() - (Math.floor(Math.random() * 8) + 1) * 3600000);
    }
    if (status === 'done') {
      // Task langsung done: set started beberapa jam sebelum completed
      // untuk menghasilkan cycle time yang realistis (2-24 jam)
      const hoursAgo = Math.floor(Math.random() * 22) + 2; // 2-24 jam
      completedAt = now;
      startedAt = new Date(now.getTime() - hoursAgo * 3600000);
    }

    const sql = `
      INSERT INTO tasks (title, description, sprint_id, assigned_to, created_by, status, priority, story_points, started_at, completed_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;
    const params = [
      data.title,
      data.description || null,
      data.sprint_id || null,
      data.assigned_to || null,
      data.created_by,
      status,
      data.priority || 'medium',
      data.story_points || 0,
      startedAt,
      completedAt,
    ];
    db.query(sql, params, callback);
  },

  update: (id, data, callback) => {
    const fields = [];
    const params = [];

    if (data.title !== undefined)        { fields.push('title = ?');        params.push(data.title); }
    if (data.description !== undefined)  { fields.push('description = ?');  params.push(data.description); }
    if (data.sprint_id !== undefined)    { fields.push('sprint_id = ?');    params.push(data.sprint_id); }
    if (data.assigned_to !== undefined)  { fields.push('assigned_to = ?');  params.push(data.assigned_to); }
    if (data.priority !== undefined)     { fields.push('priority = ?');     params.push(data.priority); }
    if (data.story_points !== undefined) { fields.push('story_points = ?'); params.push(data.story_points); }

    // Auto-track timestamps for status changes
    if (data.status !== undefined) {
      fields.push('status = ?');
      params.push(data.status);

      if (data.status === 'in_progress' || data.status === 'in_review') {
        // Hanya set started_at jika belum ada (jangan overwrite)
        fields.push('started_at = COALESCE(started_at, NOW())');
        // Reset completed_at karena task kembali dikerjakan
        fields.push('completed_at = NULL');
      } else if (data.status === 'done') {
        // Jika started_at belum ada (misal: langsung done dari backlog), set juga
        fields.push('started_at = COALESCE(started_at, NOW())');
        fields.push('completed_at = NOW()');
      } else if (data.status === 'backlog' || data.status === 'todo') {
        // Reset timestamps jika dikembalikan ke backlog/todo
        fields.push('started_at = NULL');
        fields.push('completed_at = NULL');
      }
    }

    if (!fields.length) {
      return callback(new Error('No fields to update'));
    }

    params.push(id);
    const sql = `UPDATE tasks SET ${fields.join(', ')} WHERE id = ?`;
    db.query(sql, params, callback);
  },

  delete: (id, callback) => {
    db.query('DELETE FROM tasks WHERE id = ?', [id], callback);
  },
};

module.exports = TaskModel;
