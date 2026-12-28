CREATE TABLE IF NOT EXISTS products (
  id       SERIAL PRIMARY KEY,
  sku      TEXT NOT NULL UNIQUE,
  name     TEXT NOT NULL,
  category TEXT NOT NULL,
  brand    TEXT NOT NULL DEFAULT '',
  price    INTEGER NOT NULL CHECK (price >= 0),
  stock    INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  socket   TEXT NOT NULL DEFAULT '',
  ram_type TEXT NOT NULL DEFAULT '',
  watts    INTEGER NOT NULL DEFAULT 0,  -- psu = กำลังจ่าย, ชิ้นอื่น = กำลังที่ใช้
  active   BOOLEAN NOT NULL DEFAULT TRUE
);
CREATE TABLE IF NOT EXISTS orders (
  id         SERIAL PRIMARY KEY,
  code       TEXT NOT NULL UNIQUE,
  customer   TEXT NOT NULL,
  phone      TEXT NOT NULL,
  address    TEXT NOT NULL,
  payment    TEXT NOT NULL,
  status     TEXT NOT NULL DEFAULT 'pending',
  total      INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS order_items (
  id         SERIAL PRIMARY KEY,
  order_id   INTEGER NOT NULL REFERENCES orders(id),
  product_id INTEGER NOT NULL REFERENCES products(id),
  name       TEXT NOT NULL,
  price      INTEGER NOT NULL,
  qty        INTEGER NOT NULL CHECK (qty > 0)
);
CREATE TABLE IF NOT EXISTS stock_moves (
  id         SERIAL PRIMARY KEY,
  product_id INTEGER NOT NULL REFERENCES products(id),
  change     INTEGER NOT NULL,
  reason     TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS admins (
  username TEXT PRIMARY KEY,
  password TEXT NOT NULL
);
