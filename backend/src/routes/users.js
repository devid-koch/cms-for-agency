const express = require('express');
const bcrypt = require('bcryptjs');
const { pool } = require('../db');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

router.use(requireAuth);

router.get('/', async (_req, res, next) => {
  try {
    const { rows } = await pool.query(`
      SELECT
        u.id, u.name, u.email, u.role, u.phone, u.active, u.created_at,
        COUNT(l.id)::int AS lead_count,
        COALESCE(SUM(CASE WHEN l.status = 'Won' THEN 1 ELSE 0 END), 0)::int AS won_count
      FROM users u
      LEFT JOIN leads l ON l.assigned_to = u.id
      GROUP BY u.id
      ORDER BY u.role ASC, u.name ASC
    `);

    res.json({ users: rows });
  } catch (err) {
    next(err);
  }
});

router.post('/', requireAdmin, async (req, res, next) => {
  try {
    const { name, email, password, role = 'sales', phone = '' } = req.body || {};

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required' });
    }
    if (!['admin', 'sales'].includes(role)) {
      return res.status(400).json({ error: 'Role must be admin or sales' });
    }
    const cleanPassword = String(password).trim();
    if (cleanPassword.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    const existing = await pool.query(
      'SELECT id FROM users WHERE LOWER(email) = LOWER($1)',
      [String(email).trim()]
    );
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: 'A user with this email already exists' });
    }

    const hash = bcrypt.hashSync(cleanPassword, 10);
    const { rows } = await pool.query(
      `INSERT INTO users (name, email, password_hash, role, phone)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, name, email, role, phone, active, created_at`,
      [String(name).trim(), String(email).trim().toLowerCase(), hash, role, String(phone).trim()]
    );

    res.status(201).json({
      user: { ...rows[0], lead_count: 0, won_count: 0 }
    });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', requireAdmin, async (req, res, next) => {
  try {
    const userId = Number(req.params.id);
    const { rows: existingRows } = await pool.query('SELECT * FROM users WHERE id = $1', [userId]);
    const existing = existingRows[0];
    if (!existing) {
      return res.status(404).json({ error: 'User not found' });
    }

    const { name, role, phone, active, password } = req.body || {};

    if (role !== undefined && !['admin', 'sales'].includes(role)) {
      return res.status(400).json({ error: 'Role must be admin or sales' });
    }

    const nextName = name !== undefined ? String(name).trim() : existing.name;
    const nextRole = role !== undefined ? role : existing.role;
    const nextPhone = phone !== undefined ? String(phone).trim() : existing.phone;
    const nextActive = active !== undefined ? Boolean(active) : existing.active;
    const nextHash =
      password && String(password).trim().length >= 6
        ? bcrypt.hashSync(String(password).trim(), 10)
        : existing.password_hash;

    const { rows } = await pool.query(
      `UPDATE users
       SET name = $1, role = $2, phone = $3, active = $4, password_hash = $5
       WHERE id = $6
       RETURNING id, name, email, role, phone, active, created_at`,
      [nextName, nextRole, nextPhone, nextActive, nextHash, userId]
    );

    res.json({ user: rows[0] });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
