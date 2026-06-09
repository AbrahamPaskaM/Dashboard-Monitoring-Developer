// models/dashboardModel.js
const db = require('../config/db');

const DashboardModel = {
  /**
   * Velocity Chart — planned vs actual story points per sprint
   * Digunakan untuk menampilkan bar/line chart velocity tim
   */
  getVelocity: (callback) => {
    const sql = `
      SELECT
        s.id AS sprint_id,
        s.name AS sprint_name,
        s.status AS sprint_status,
        s.velocity_planned,
        s.velocity_actual,
        COALESCE(SUM(CASE WHEN t.status = 'done' THEN t.story_points ELSE 0 END), 0) AS computed_actual,
        COUNT(t.id) AS total_tasks,
        SUM(CASE WHEN t.status = 'done' THEN 1 ELSE 0 END) AS completed_tasks
      FROM sprints s
      LEFT JOIN tasks t ON t.sprint_id = s.id
      GROUP BY s.id
      ORDER BY s.start_date ASC
    `;
    db.query(sql, callback);
  },

  /**
   * Cycle Time — rata-rata waktu dari in_progress ke done per sprint
   * Dalam satuan jam (hours)
   */
  getCycleTime: (filters, callback) => {
    let sql = `
      SELECT
        s.id AS sprint_id,
        s.name AS sprint_name,
        COALESCE(ROUND(
          AVG(TIMESTAMPDIFF(HOUR, t.started_at, t.completed_at)),
          1
        ), 0) AS avg_cycle_time_hours,
        COALESCE(MIN(TIMESTAMPDIFF(HOUR, t.started_at, t.completed_at)), 0) AS min_cycle_time_hours,
        COALESCE(MAX(TIMESTAMPDIFF(HOUR, t.started_at, t.completed_at)), 0) AS max_cycle_time_hours,
        COUNT(t.id) AS completed_tasks
      FROM sprints s
      LEFT JOIN tasks t ON t.sprint_id = s.id
        AND t.started_at IS NOT NULL
        AND t.completed_at IS NOT NULL
        AND t.status = 'done'
      WHERE 1=1
    `;
    const params = [];

    if (filters && filters.sprint_id) {
      sql += ' AND s.id = ?';
      params.push(filters.sprint_id);
    }

    sql += ' GROUP BY s.id ORDER BY s.start_date ASC';
    db.query(sql, params, callback);
  },

  /**
   * Bug Reopen Rate — persentase bug yang pernah di-reopen per sprint
   */
  getBugReopenRate: (filters, callback) => {
    let sql = `
      SELECT
        s.id AS sprint_id,
        s.name AS sprint_name,
        COUNT(b.id) AS total_bugs,
        COALESCE(SUM(CASE WHEN b.reopen_count > 0 THEN 1 ELSE 0 END), 0) AS reopened_bugs,
        COALESCE(ROUND(
          (SUM(CASE WHEN b.reopen_count > 0 THEN 1 ELSE 0 END) / NULLIF(COUNT(b.id), 0)) * 100,
          1
        ), 0) AS reopen_rate_percent,
        COALESCE(SUM(b.reopen_count), 0) AS total_reopens
      FROM sprints s
      LEFT JOIN bugs b ON b.sprint_id = s.id
      WHERE 1=1
    `;
    const params = [];

    if (filters && filters.sprint_id) {
      sql += ' AND s.id = ?';
      params.push(filters.sprint_id);
    }

    sql += ' GROUP BY s.id ORDER BY s.start_date ASC';
    db.query(sql, params, callback);
  },

  /**
   * Overview — ringkasan keseluruhan untuk dashboard home
   */
  getOverview: (callback) => {
    const sql = `
      SELECT
        (SELECT COUNT(*) FROM users WHERE is_active = 1) AS total_users,
        (SELECT COUNT(*) FROM sprints WHERE status = 'active') AS active_sprints,
        (SELECT COUNT(*) FROM tasks) AS total_tasks,
        (SELECT COUNT(*) FROM tasks WHERE status = 'done') AS completed_tasks,
        (SELECT COUNT(*) FROM tasks WHERE status = 'in_progress') AS in_progress_tasks,
        (SELECT COUNT(*) FROM tasks WHERE status = 'backlog') AS backlog_tasks,
        (SELECT COUNT(*) FROM bugs WHERE status IN ('open', 'reopened')) AS open_bugs,
        (SELECT COUNT(*) FROM bugs) AS total_bugs,
        (SELECT COUNT(*) FROM daily_standups WHERE standup_date = CURDATE()) AS today_standups
    `;
    db.query(sql, callback);
  },

  /**
   * Task Distribution — jumlah task per status untuk pie/donut chart
   */
  getTaskDistribution: (sprintId, callback) => {
    let sql = `
      SELECT
        status,
        COUNT(*) AS count,
        COALESCE(SUM(story_points), 0) AS total_story_points
      FROM tasks
      WHERE 1=1
    `;
    const params = [];

    if (sprintId) {
      sql += ' AND sprint_id = ?';
      params.push(sprintId);
    }

    sql += ' GROUP BY status ORDER BY FIELD(status, "backlog", "todo", "in_progress", "in_review", "done")';
    db.query(sql, params, callback);
  },

  /**
   * Team Workload — jumlah task dan bug per developer
   */
  getTeamWorkload: (sprintId, callback) => {
    let sql = `
      SELECT
        u.id AS user_id,
        u.name AS user_name,
        COUNT(DISTINCT t.id) AS assigned_tasks,
        SUM(CASE WHEN t.status = 'done' THEN 1 ELSE 0 END) AS completed_tasks,
        SUM(CASE WHEN t.status = 'in_progress' THEN 1 ELSE 0 END) AS in_progress_tasks,
        COALESCE(SUM(t.story_points), 0) AS total_story_points,
        (SELECT COUNT(*) FROM bugs b WHERE b.assigned_to = u.id AND b.status IN ('open', 'in_progress', 'reopened')) AS open_bugs
      FROM users u
      LEFT JOIN tasks t ON t.assigned_to = u.id
    `;
    const params = [];

    if (sprintId) {
      sql += ' AND t.sprint_id = ?';
      params.push(sprintId);
    }

    sql += `
      WHERE u.is_active = 1
      GROUP BY u.id
      ORDER BY assigned_tasks DESC
    `;
    db.query(sql, params, callback);
  },
};

module.exports = DashboardModel;
