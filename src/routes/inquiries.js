const router = require('express').Router();
const { pool } = require('../db');
const { requireAuth, requireRole } = require('../middleware/auth');

// POST /api/inquiries  { listing_id, quantity_requested, message }  (buyers only)
router.post('/', requireAuth, requireRole('buyer'), async (req, res) => {
  try {
    const { listing_id, quantity_requested, message } = req.body;
    if (!listing_id || !(Number(quantity_requested) > 0)) {
      return res.status(400).json({ error: 'Listing and a quantity above 0 are required.' });
    }
    const listing = await pool.query('SELECT freshness_status FROM listings WHERE id=$1', [listing_id]);
    if (!listing.rows[0]) return res.status(404).json({ error: 'Listing not found.' });
    if (listing.rows[0].freshness_status === 'sold_out') {
      return res.status(400).json({ error: 'This produce is sold out.' });
    }
    const { rows } = await pool.query(
      `INSERT INTO inquiries (listing_id, buyer_id, quantity_requested, message)
       VALUES ($1,$2,$3,$4) RETURNING *`,
      [listing_id, req.user.id, quantity_requested, message || null]);
    res.status(201).json(rows[0]);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Server error.' });
  }
});

// GET /api/inquiries/mine  (buyer tracks their requests)
router.get('/mine', requireAuth, requireRole('buyer'), async (req, res) => {
  const { rows } = await pool.query(
    `SELECT i.*, l.produce_name, l.unit, l.unit_price, l.market, u.name AS seller_name, u.phone AS seller_phone
     FROM inquiries i JOIN listings l ON l.id = i.listing_id JOIN users u ON u.id = l.seller_id
     WHERE i.buyer_id = $1 ORDER BY i.created_at DESC`, [req.user.id]);
  res.json(rows);
});

// GET /api/inquiries/received  (farmer sees inquiries on their listings)
router.get('/received', requireAuth, requireRole('farmer'), async (req, res) => {
  const { rows } = await pool.query(
    `SELECT i.*, l.produce_name, l.unit, l.market, b.name AS buyer_name, b.phone AS buyer_phone
     FROM inquiries i JOIN listings l ON l.id = i.listing_id JOIN users b ON b.id = i.buyer_id
     WHERE l.seller_id = $1 ORDER BY i.created_at DESC`, [req.user.id]);
  res.json(rows);
});

// PATCH /api/inquiries/:id  { status: 'accepted' | 'declined' }  (the listing's farmer)
router.patch('/:id', requireAuth, requireRole('farmer'), async (req, res) => {
  const { status } = req.body;
  if (!['accepted', 'declined'].includes(status)) {
    return res.status(400).json({ error: 'Status must be accepted or declined.' });
  }
  const { rows } = await pool.query(
    `UPDATE inquiries i SET status = $1
     FROM listings l WHERE i.id = $2 AND l.id = i.listing_id AND l.seller_id = $3
     RETURNING i.*`, [status, req.params.id, req.user.id]);
  if (!rows[0]) return res.status(404).json({ error: 'Inquiry not found.' });
  res.json(rows[0]);
});

module.exports = router;
