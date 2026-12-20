const router = require('express').Router();
const { pool } = require('../db');
const { requireAuth, requireRole } = require('../middleware/auth');

const STATUSES = ['fresh', 'sell_soon', 'sold_out'];

function validate(b) {
  if (!b.produce_name || !b.market) return 'Produce name and market are required.';
  if (!(Number(b.quantity) >= 0)) return 'Quantity must be a number (0 or more).';
  if (!(Number(b.unit_price) >= 0)) return 'Unit price must be a number (0 or more).';
  if (b.freshness_status && !STATUSES.includes(b.freshness_status)) return 'Invalid freshness status.';
  return null;
}

// GET /api/listings?q=&produce=&location=&status=   (public)
router.get('/', async (req, res) => {
  try {
    const { q, produce, location, status } = req.query;
    const where = [];
    const params = [];
    // "?" in a clause is replaced by the same $n placeholder everywhere it appears
    const add = (sql, val) => {
      params.push(val);
      where.push(sql.split('?').join('$' + params.length));
    };

    if (q) add('(l.produce_name ILIKE ? OR l.variety ILIKE ? OR l.market ILIKE ?)', `%${q}%`);
    if (produce) add('l.produce_name ILIKE ?', `%${produce}%`);
    if (location) add('(l.market ILIKE ? OR u.region ILIKE ?)', `%${location}%`);
    if (status && STATUSES.includes(status)) add('l.freshness_status = ?', status);

    const sql = `
      SELECT l.*, u.name AS seller_name, u.region AS seller_region, u.phone AS seller_phone
      FROM listings l JOIN users u ON u.id = l.seller_id
      ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
      ORDER BY (l.freshness_status = 'sell_soon') DESC, l.created_at DESC
      LIMIT 200`;
    const { rows } = await pool.query(sql, params);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error.' });
  }
});

// GET /api/listings/mine  (farmer's own listings)
router.get('/mine', requireAuth, requireRole('farmer'), async (req, res) => {
  const { rows } = await pool.query(
    'SELECT * FROM listings WHERE seller_id = $1 ORDER BY created_at DESC', [req.user.id]);
  res.json(rows);
});

// GET /api/listings/:id
router.get('/:id', async (req, res) => {
  const { rows } = await pool.query(
    `SELECT l.*, u.name AS seller_name, u.region AS seller_region, u.phone AS seller_phone
     FROM listings l JOIN users u ON u.id = l.seller_id WHERE l.id = $1`, [req.params.id]);
  if (!rows[0]) return res.status(404).json({ error: 'Listing not found.' });
  res.json(rows[0]);
});

// POST /api/listings  (farmers only)
router.post('/', requireAuth, requireRole('farmer'), async (req, res) => {
  try {
    const err = validate(req.body);
    if (err) return res.status(400).json({ error: err });
    const b = req.body;
    const { rows } = await pool.query(
      `INSERT INTO listings (seller_id, produce_name, variety, quantity, unit, unit_price, market, freshness_status, availability_note)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
      [req.user.id, b.produce_name, b.variety || null, b.quantity, b.unit || 'kg',
       b.unit_price, b.market, b.freshness_status || 'fresh', b.availability_note || null]);
    res.status(201).json(rows[0]);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Server error.' });
  }
});

// PUT /api/listings/:id  (owner farmer OR admin)
router.put('/:id', requireAuth, requireRole('farmer', 'admin'), async (req, res) => {
  try {
    const err = validate(req.body);
    if (err) return res.status(400).json({ error: err });
    const b = req.body;
    const isAdmin = req.user.role === 'admin';
    const { rows } = await pool.query(
      `UPDATE listings SET produce_name=$1, variety=$2, quantity=$3, unit=$4, unit_price=$5,
         market=$6, freshness_status=$7, availability_note=$8, updated_at=NOW()
       WHERE id=$9 AND (seller_id=$10 OR $11) RETURNING *`,
      [b.produce_name, b.variety || null, b.quantity, b.unit || 'kg', b.unit_price, b.market,
       b.freshness_status || 'fresh', b.availability_note || null, req.params.id, req.user.id, isAdmin]);
    if (!rows[0]) return res.status(404).json({ error: 'Listing not found or not yours.' });
    res.json(rows[0]);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Server error.' });
  }
});

// DELETE /api/listings/:id  (owner farmer OR admin)
router.delete('/:id', requireAuth, requireRole('farmer', 'admin'), async (req, res) => {
  const isAdmin = req.user.role === 'admin';
  const { rowCount } = await pool.query(
    'DELETE FROM listings WHERE id=$1 AND (seller_id=$2 OR $3)', [req.params.id, req.user.id, isAdmin]);
  if (!rowCount) return res.status(404).json({ error: 'Listing not found or not yours.' });
  res.json({ message: 'Listing deleted.' });
});

module.exports = router;
