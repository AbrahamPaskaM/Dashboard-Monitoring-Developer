// controllers/authController.js
const db = require('../config/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// Abort early if JWT secret is not provided.
if (!process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET environment variable is required');
}
const jwtSecret = process.env.JWT_SECRET;

// ---------- REGISTER ----------
// SECURITY: User TIDAK bisa memilih role sendiri.
// - User pertama yang mendaftar otomatis menjadi Tech Lead (role_id=1)
// - Semua user berikutnya otomatis menjadi Product Owner / PO (role_id=3)
// - Hanya Tech Lead yang bisa mengubah role user via PUT /api/users/:id
exports.register = async (req, res) => {
  const { name, email, password } = req.body;
  // NOTE: role_id dari request body SENGAJA diabaikan untuk keamanan

  // --- Validasi input ---
  if (!name || !email || !password) {
    return res.status(400).json({ message: 'Name, email, and password are required' });
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({ message: 'Email must be valid' });
  }

  if (password.length < 8) {
    return res.status(400).json({ message: 'Password minimal 8 karakter' });
  }

  // 1️⃣ Cek apakah ini user pertama (untuk auto-assign Tech Lead)
  db.query('SELECT COUNT(*) AS total FROM users', (err, countRows) => {
    if (err) {
      return res.status(500).json({ message: 'Database error', error: err.message });
    }

    const isFirstUser = countRows[0].total === 0;
    // User pertama = Tech Lead (1), sisanya = Product Owner / PO (3)
    const assignedRoleId = isFirstUser ? 1 : 3;

    // 2️⃣ Check if the email already exists
    const checkSql = 'SELECT id FROM users WHERE email = ?';
    db.query(checkSql, [email], async (err, rows) => {
      if (err) {
        return res.status(500).json({ message: 'Database error', error: err.message });
      }
      if (rows.length) {
        return res.status(409).json({ message: 'Email already registered' });
      }

      // 3️⃣ Hash password
      try {
        const hashedPassword = await bcrypt.hash(password, 10);

        // 4️⃣ Insert user dengan role yang sudah ditentukan server
        const insertSql = `
          INSERT INTO users (name, email, password, role_id)
          VALUES (?, ?, ?, ?)
        `;
        db.query(insertSql, [name, email, hashedPassword, assignedRoleId], (err, result) => {
          if (err) {
            return res.status(500).json({ message: 'Database error', error: err.message });
          }

          // Ambil nama role untuk response
          const roleName = isFirstUser ? 'tech_lead' : 'product_owner';
          res.status(201).json({
            message: isFirstUser
              ? 'User created sebagai Tech Lead (user pertama)'
              : 'User created sebagai Product Owner (PO)',
            user: {
              id: result.insertId,
              name,
              email,
              role_id: assignedRoleId,
              role_name: roleName,
            },
          });
        });
      } catch (hashErr) {
        return res.status(500).json({ message: 'Password hashing failed', error: hashErr.message });
      }
    });
  });
};

// ---------- LOGIN ----------
exports.login = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required' });
  }

  // JOIN roles untuk mendapatkan role_name, filter hanya user aktif
  const sql = `
    SELECT u.id, u.name, u.email, u.password, u.role_id, u.is_active,
           r.name AS role_name
    FROM users u
    JOIN roles r ON u.role_id = r.id
    WHERE u.email = ?
  `;

  db.query(sql, [email], async (err, results) => {
    if (err) {
      return res.status(500).json({ message: 'Database error', error: err.message });
    }

    if (!results || results.length === 0) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const user = results[0];

    // Cek apakah user sudah dinonaktifkan
    if (!user.is_active) {
      return res.status(403).json({ message: 'Akun Anda telah dinonaktifkan. Hubungi Tech Lead.' });
    }
    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    // Payload sekarang berisi role_name yang valid dari JOIN
    const payload = {
      id: user.id,
      name: user.name,
      email: user.email,
      role_id: user.role_id,
      role_name: user.role_name,
    };

    const token = jwt.sign(payload, jwtSecret, { expiresIn: '1d' });

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role_id: user.role_id,
        role_name: user.role_name,
      },
    });
  });
};
