require('dotenv').config(); // Load .env paling awal sebelum semua module

const express = require('express');
const cors = require('cors');
const path = require('path');
const { testConnection } = require('./config/db');
const errorHandler = require('./middlewares/errorHandler');

const app = express();

// ---------- Middleware ----------
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// ---------- Serve Static Files (HTML/CSS/JS) ----------
app.use(express.static(path.join(__dirname, '..', 'public')));

// ---------- Routes ----------
const authRoutes      = require('./routes/authRoutes');
const userRoutes      = require('./routes/userRoutes');
const sprintRoutes    = require('./routes/sprintRoutes');
const taskRoutes      = require('./routes/taskRoutes');
const bugRoutes       = require('./routes/bugRoutes');
const standupRoutes   = require('./routes/standupRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const reportRoutes    = require('./routes/reportRoutes');

app.use('/api/auth',      authRoutes);
app.use('/api/users',     userRoutes);
app.use('/api/sprints',   sprintRoutes);
app.use('/api/tasks',     taskRoutes);
app.use('/api/bugs',      bugRoutes);
app.use('/api/standups',  standupRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/reports',   reportRoutes);

// ---------- Health check ----------
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ---------- Redirect root to login ----------
app.get('/', (_req, res) => {
  res.redirect('/login.html');
});

// ---------- 404 handler ----------
app.use((_req, res) => {
  // Jika request ke /api, return JSON 404
  if (_req.path.startsWith('/api')) {
    return res.status(404).json({ message: 'Endpoint not found' });
  }
  // Untuk request lain, redirect ke login
  res.redirect('/login.html');
});

// ---------- Global error handler (harus paling terakhir) ----------
app.use(errorHandler);

// ---------- Start server ----------
const PORT = process.env.PORT || 3000;

testConnection()
  .then(() => {
    console.log('✅ Database connected');
    app.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));
  })
  .catch((err) => {
    console.error('❌ Database connection failed:', err.message);
    process.exit(1);
  });