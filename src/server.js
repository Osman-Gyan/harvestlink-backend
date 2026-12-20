require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { initDb } = require('./db');

const app = express();

const allowed = (process.env.FRONTEND_URL || '').split(',').map(s => s.trim()).filter(Boolean);
app.use(cors({
  origin: (origin, cb) => {
    // allow tools like curl/Postman (no origin) and any origin listed in FRONTEND_URL
    if (!origin || allowed.includes(origin)) return cb(null, true);
    cb(null, false); // browser will block the response
  },
}));
app.use(express.json());

app.get('/', (req, res) => res.json({ name: 'HarvestLink Board API', status: 'ok' }));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/listings', require('./routes/listings'));
app.use('/api/inquiries', require('./routes/inquiries'));
app.use('/api/guides', require('./routes/guides'));
app.use('/api/admin', require('./routes/admin'));

app.use((req, res) => res.status(404).json({ error: 'Route not found.' }));
app.use((err, req, res, next) => {
  console.error(err.message);
  res.status(500).json({ error: err.message || 'Server error.' });
});

const PORT = process.env.PORT || 5000;
initDb()
  .then(() => app.listen(PORT, () => console.log(`API running on port ${PORT}`)))
  .catch(err => { console.error('Database setup failed:', err.message); process.exit(1); });
