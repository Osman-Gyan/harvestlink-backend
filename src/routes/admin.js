const router = require('express').Router();
const { pool } = require('../db');
const { requireAuth, requireRole } = require('../middleware/auth');

router.use(requireAuth, requireRole('admin'));

// GET /api/admin/stats
router.get('/stats', async (req, res) => {
  const [active, total, inq, roles, byStatus] = await Promise.all([
    pool.query("SELECT COUNT(*)::int AS n FROM listings WHERE freshness_status <> 'sold_out'"),
    pool.query('SELECT COUNT(*)::int AS n FROM listings'),
    pool.query('SELECT COUNT(*)::int AS n FROM inquiries'),
    pool.query('SELECT role, COUNT(*)::int AS n FROM users GROUP BY role'),
    pool.query('SELECT status, COUNT(*)::int AS n FROM inquiries GROUP BY status'),
  ]);
  res.json({
    active_listings: active.rows[0].n,
    total_listings: total.rows[0].n,
    inquiries_placed: inq.rows[0].n,
    users_by_role: Object.fromEntries(roles.rows.map(r => [r.role, r.n])),
    inquiries_by_status: Object.fromEntries(byStatus.rows.map(r => [r.status, r.n])),
  });
});

// GET /api/admin/listings  (all listings with seller, for moderation)
router.get('/listings', async (req, res) => {
  const { rows } = await pool.query(
    `SELECT l.*, u.name AS seller_name FROM listings l JOIN users u ON u.id = l.seller_id
     ORDER BY l.created_at DESC`);
  res.json(rows);
});

module.exports = router;
