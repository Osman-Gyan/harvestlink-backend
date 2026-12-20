// Creates the admin account and sample guides/listings. Safe to run more than once.
require('dotenv').config();
const bcrypt = require('bcryptjs');
const { pool, initDb } = require('./db');

async function upsertUser(name, email, password, role, region, phone, market) {
  const hash = await bcrypt.hash(password, 10);
  const { rows } = await pool.query(
    `INSERT INTO users (name, email, password_hash, role, region, phone, preferred_market)
     VALUES ($1, LOWER($2), $3, $4, $5, $6, $7)
     ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name RETURNING id`,
    [name, email, hash, role, region, phone, market]);
  return rows[0].id;
}

(async () => {
  await initDb();
  await upsertUser('Site Admin', process.env.ADMIN_EMAIL || 'admin@harvestlink.com',
    process.env.ADMIN_PASSWORD || 'Admin@12345', 'admin', 'Greater Accra', null, null);
  const adminId = (await pool.query('SELECT id FROM users WHERE role=$1 LIMIT 1', ['admin'])).rows[0].id;
  const farmerId = await upsertUser('Ama Mensah', 'farmer@test.com', 'password123', 'farmer',
    'Ashanti', '0244000001', 'Kumasi Central Market');
  await upsertUser('Kofi Trader', 'buyer@test.com', 'password123', 'buyer',
    'Greater Accra', '0244000002', 'Makola Market');

  const guideCount = (await pool.query('SELECT COUNT(*)::int AS n FROM guides')).rows[0].n;
  if (guideCount === 0) {
    const g = [
      ['Harvest tomatoes at the right stage', 'Tomatoes', 'harvesting',
       'Pick at the breaker or pink stage if the market is more than a day away. Harvest in the cool morning, use a clean sharp knife, and never pull fruit by hand. Avoid harvesting right after rain.'],
      ['Use ventilated plastic crates', 'Tomatoes', 'crate handling',
       'Pack tomatoes in shallow ventilated crates, no more than three layers deep. Deep baskets crush the bottom layer and trap heat, which speeds up rotting. Do not sit or stand on crates.'],
      ['Dry maize to 13 percent moisture', 'Maize', 'drying',
       'Spread cobs or grain thinly on tarpaulin, never on bare soil. Turn it several times a day. Grain is dry enough when it cracks (not squashes) between your teeth. Wet maize grows aflatoxin mould.'],
      ['Store maize in hermetic bags', 'Maize', 'storage',
       'Use clean, airtight (hermetic) bags in a cool, dry room raised off the floor on pallets. Keep away from walls. Check regularly for weevils and damp patches.'],
      ['Handle plantain bunches gently', 'Plantain', 'crate handling',
       'Cut bunches with a short stalk, pad vehicles with leaves or foam, and never stack bunches more than two high. Bruised fingers ripen unevenly and spoil fast.'],
      ['Process cassava within 48 hours', 'Cassava', 'spoilage',
       'Cassava roots start to spoil 24 to 48 hours after harvest (vascular streaking). Sell or process into gari, flour or chips quickly, or wax and cool-store roots when possible.'],
      ['Keep yam tubers cool and shaded', 'Yam', 'storage',
       'Store tubers in a ventilated barn in the shade, standing upright or laid in single layers. Remove any rotting tuber right away so rot does not spread.'],
    ];
    for (const x of g) {
      await pool.query('INSERT INTO guides (title, crop, topic, content, created_by) VALUES ($1,$2,$3,$4,$5)',
        [...x, adminId]);
    }
  }

  const listingCount = (await pool.query('SELECT COUNT(*)::int AS n FROM listings')).rows[0].n;
  if (listingCount === 0) {
    const l = [
      ['Tomatoes', 'Pomodoro', 200, 'crate', 350, 'Kumasi Central Market', 'sell_soon', 'Fully ripe, sell within 2 days'],
      ['Maize', 'Obaatanpa', 50, 'bag', 280, 'Techiman Market', 'fresh', 'Dried, harvested last week'],
      ['Plantain', 'Apem', 80, 'bunch', 60, 'Kejetia Market', 'fresh', 'Fresh harvest'],
      ['Cassava', 'Bankye', 0, 'kg', 4, 'Ejura Market', 'sold_out', 'Sold out until next harvest'],
    ];
    for (const x of l) {
      await pool.query(
        `INSERT INTO listings (seller_id, produce_name, variety, quantity, unit, unit_price, market, freshness_status, availability_note)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`, [farmerId, ...x]);
    }
  }
  console.log('Seed complete. Admin:', process.env.ADMIN_EMAIL || 'admin@harvestlink.com');
  await pool.end();
})().catch(e => { console.error(e); process.exit(1); });
