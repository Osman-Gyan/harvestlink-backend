const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../db');
const { requireAuth } = require('../middleware/auth');

const PUBLIC_FIELDS = 'id, name, email, role, region, phone, preferred_market, bio, created_at';

function sign(user) {
  return jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '7d' });
}

// POST /api/auth/register  (admins cannot self-register)
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, role, region, phone, preferred_market } = req.body;
    if (!name || !email || !password || !role) {
      return res.status(400).json({ error: 'Name, email, password and role are required.' });
    }
    if (!['farmer', 'buyer'].includes(role)) {
      return res.status(400).json({ error: 'Role must be farmer or buyer.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }
    const hash = await bcrypt.hash(password, 10);
    const { rows } = await pool.query(
      `INSERT INTO users (name, email, password_hash, role, region, phone, preferred_market)
       VALUES ($1, LOWER($2), $3, $4, $5, $6, $7) RETURNING ${PUBLIC_FIELDS}`,
      [name, email, hash, role, region || null, phone || null, preferred_market || null]
    );
    res.status(201).json({ token: sign(rows[0]), user: rows[0] });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'That email is already registered.' });
    console.error(err);
    res.status(500).json({ error: 'Server error.' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password are required.' });
    const { rows } = await pool.query('SELECT * FROM users WHERE email = LOWER($1)', [email]);
    const user = rows[0];
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    delete user.password_hash;
    res.json({ token: sign(user), user });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error.' });
  }
});

// GET /api/auth/me
router.get('/me', requireAuth, async (req, res) => {
  const { rows } = await pool.query(`SELECT ${PUBLIC_FIELDS} FROM users WHERE id = $1`, [req.user.id]);
  if (!rows[0]) return res.status(404).json({ error: 'User not found.' });
  res.json(rows[0]);
});

// PUT /api/auth/me  (update own profile)
router.put('/me', requireAuth, async (req, res) => {
  try {
    const { name, region, phone, preferred_market, bio } = req.body;
    if (!name) return res.status(400).json({ error: 'Name is required.' });
    const { rows } = await pool.query(
      `UPDATE users SET name=$1, region=$2, phone=$3, preferred_market=$4, bio=$5
       WHERE id=$6 RETURNING ${PUBLIC_FIELDS}`,
      [name, region || null, phone || null, preferred_market || null, bio || null, req.user.id]
    );
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error.' });
  }
});

module.exports = router;
