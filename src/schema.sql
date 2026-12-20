CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role VARCHAR(10) NOT NULL CHECK (role IN ('farmer','buyer','admin')),
  region VARCHAR(100),
  phone VARCHAR(30),
  preferred_market VARCHAR(150),
  bio TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS listings (
  id SERIAL PRIMARY KEY,
  seller_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  produce_name VARCHAR(100) NOT NULL,
  variety VARCHAR(100),
  quantity NUMERIC(12,2) NOT NULL CHECK (quantity >= 0),
  unit VARCHAR(30) NOT NULL DEFAULT 'kg',
  unit_price NUMERIC(12,2) NOT NULL CHECK (unit_price >= 0),
  market VARCHAR(150) NOT NULL,
  freshness_status VARCHAR(20) NOT NULL DEFAULT 'fresh'
    CHECK (freshness_status IN ('fresh','sell_soon','sold_out')),
  availability_note TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS inquiries (
  id SERIAL PRIMARY KEY,
  listing_id INTEGER NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  buyer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  quantity_requested NUMERIC(12,2) NOT NULL CHECK (quantity_requested > 0),
  message TEXT,
  status VARCHAR(10) NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','accepted','declined')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS guides (
  id SERIAL PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  crop VARCHAR(100) NOT NULL,
  topic VARCHAR(50) NOT NULL,
  content TEXT NOT NULL,
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_listings_produce ON listings (LOWER(produce_name));
CREATE INDEX IF NOT EXISTS idx_inquiries_buyer ON inquiries (buyer_id);
CREATE INDEX IF NOT EXISTS idx_inquiries_listing ON inquiries (listing_id);
