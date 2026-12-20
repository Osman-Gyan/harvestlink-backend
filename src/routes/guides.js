const router = require('express').Router();
const { pool } = require('../db');
const { requireAuth, requireRole } = require('../middleware/auth');

// GET /api/guides?q=&crop=&topic=   (public)
router.get('/', async (req, res) => {
  const { q, crop, topic } = req.query;
  const where = [];
  const params = [];
  if (q) { params.push(`%${q}%`); where.push(`(title ILIKE $${params.length} OR content ILIKE $${params.length})`); }
  if (crop) { params.push(`%${crop}%`); where.push(`crop ILIKE $${params.length}`); }
  if (topic) { params.push(topic); where.push(`topic = $${params.length}`); }
  const { rows } = await pool.query(
    `SELECT * FROM guides ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY crop, title`, params);
  res.json(rows);
});

function check(b) {
  return b.title && b.crop && b.topic && b.content ? null : 'Title, crop, topic and content are required.';
}

// Admin-only create / update / delete
router.post('/', requireAuth, requireRole('admin'), async (req, res) => {
  const err = check(req.body);
  if (err) return res.status(400).json({ error: err });
  const { title, crop, topic, content } = req.body;
  const { rows } = await pool.query(
    'INSERT INTO guides (title, crop, topic, content, created_by) VALUES ($1,$2,$3,$4,$5) RETURNING *',
    [title, crop, topic, content, req.user.id]);
  res.status(201).json(rows[0]);
});

router.put('/:id', requireAuth, requireRole('admin'), async (req, res) => {
  const err = check(req.body);
  if (err) return res.status(400).json({ error: err });
  const { title, crop, topic, content } = req.body;
  const { rows } = await pool.query(
    'UPDATE guides SET title=$1, crop=$2, topic=$3, content=$4, updated_at=NOW() WHERE id=$5 RETURNING *',
    [title, crop, topic, content, req.params.id]);
  if (!rows[0]) return res.status(404).json({ error: 'Guide not found.' });
  res.json(rows[0]);
});

router.delete('/:id', requireAuth, requireRole('admin'), async (req, res) => {
  const { rowCount } = await pool.query('DELETE FROM guides WHERE id=$1', [req.params.id]);
  if (!rowCount) return res.status(404).json({ error: 'Guide not found.' });
  res.json({ message: 'Guide deleted.' });
});

module.exports = router;
