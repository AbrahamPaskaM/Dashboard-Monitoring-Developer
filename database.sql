-- ============================================
-- Database Schema: db_monitoring
-- Dashboard Monitoring Produktivitas Tim Dev
-- ============================================

CREATE DATABASE IF NOT EXISTS db_monitoring;
USE db_monitoring;

-- ============================================
-- 1. ROLES
-- ============================================
CREATE TABLE IF NOT EXISTS roles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE COMMENT 'tech_lead | developer | product_owner',
    description VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Seed default roles
INSERT INTO roles (name, description) VALUES
    ('tech_lead', 'Technical Lead - manages sprints, assigns tasks, reviews bugs'),
    ('developer', 'Developer - works on tasks, reports bugs, logs standups'),
    ('product_owner', 'Product Owner - views dashboard, manages sprints priorities')
ON DUPLICATE KEY UPDATE description = VALUES(description);

-- ============================================
-- 2. USERS
-- ============================================
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role_id INT NOT NULL,
    avatar_url VARCHAR(500) DEFAULT NULL,
    is_active TINYINT(1) DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE RESTRICT
);

-- ============================================
-- 3. SPRINTS
-- ============================================
CREATE TABLE IF NOT EXISTS sprints (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    goal TEXT,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    status ENUM('planning', 'active', 'completed', 'cancelled') DEFAULT 'planning',
    velocity_planned INT DEFAULT 0 COMMENT 'Total planned story points',
    velocity_actual INT DEFAULT 0 COMMENT 'Total completed story points',
    created_by INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
);

-- ============================================
-- 4. TASKS
-- ============================================
CREATE TABLE IF NOT EXISTS tasks (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    sprint_id INT,
    assigned_to INT,
    created_by INT,
    status ENUM('backlog', 'todo', 'in_progress', 'in_review', 'done') DEFAULT 'backlog',
    priority ENUM('low', 'medium', 'high', 'critical') DEFAULT 'medium',
    story_points INT DEFAULT 0,
    started_at TIMESTAMP NULL COMMENT 'Timestamp when task was moved to in_progress',
    completed_at TIMESTAMP NULL COMMENT 'Timestamp when task was moved to done',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (sprint_id) REFERENCES sprints(id) ON DELETE SET NULL,
    FOREIGN KEY (assigned_to) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
);

-- ============================================
-- 5. BUGS
-- ============================================
CREATE TABLE IF NOT EXISTS bugs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    sprint_id INT,
    reported_by INT,
    assigned_to INT,
    status ENUM('open', 'in_progress', 'resolved', 'closed', 'reopened') DEFAULT 'open',
    severity ENUM('low', 'medium', 'high', 'critical') DEFAULT 'medium',
    reopen_count INT DEFAULT 0 COMMENT 'Number of times this bug has been reopened',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (sprint_id) REFERENCES sprints(id) ON DELETE SET NULL,
    FOREIGN KEY (reported_by) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (assigned_to) REFERENCES users(id) ON DELETE SET NULL
);

-- ============================================
-- 6. BUG HISTORY (for Reopen Rate tracking)
-- ============================================
CREATE TABLE IF NOT EXISTS bug_history (
    id INT AUTO_INCREMENT PRIMARY KEY,
    bug_id INT NOT NULL,
    previous_status ENUM('open', 'in_progress', 'resolved', 'closed', 'reopened'),
    new_status ENUM('open', 'in_progress', 'resolved', 'closed', 'reopened') NOT NULL,
    changed_by INT,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (bug_id) REFERENCES bugs(id) ON DELETE CASCADE,
    FOREIGN KEY (changed_by) REFERENCES users(id) ON DELETE SET NULL
);

-- ============================================
-- 7. DAILY STANDUPS
-- ============================================
CREATE TABLE IF NOT EXISTS daily_standups (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    sprint_id INT,
    standup_date DATE NOT NULL,
    yesterday TEXT COMMENT 'What was done yesterday',
    today TEXT COMMENT 'What will be done today',
    blockers TEXT COMMENT 'Any blockers or impediments',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (sprint_id) REFERENCES sprints(id) ON DELETE SET NULL,
    UNIQUE KEY unique_daily_standup (user_id, standup_date)
);

-- ============================================
-- INDEXES for performance
-- ============================================
CREATE INDEX idx_tasks_sprint ON tasks(sprint_id);
CREATE INDEX idx_tasks_assigned ON tasks(assigned_to);
CREATE INDEX idx_tasks_status ON tasks(status);
CREATE INDEX idx_bugs_sprint ON bugs(sprint_id);
CREATE INDEX idx_bugs_assigned ON bugs(assigned_to);
CREATE INDEX idx_bugs_status ON bugs(status);
CREATE INDEX idx_bug_history_bug ON bug_history(bug_id);
CREATE INDEX idx_standups_user ON daily_standups(user_id);
CREATE INDEX idx_standups_date ON daily_standups(standup_date);

