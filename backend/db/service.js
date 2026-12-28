// ตารางสำหรับค่าจัดส่ง ประกัน และการแจ้งเคลม (รันซ้ำได้ ไม่ลบข้อมูลเดิม)
export async function migrateService(client) {
  await client.query(`
    ALTER TABLE products ADD COLUMN IF NOT EXISTS warranty_months INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE order_items ADD COLUMN IF NOT EXISTS warranty_months INTEGER;  -- ค่าตอนขาย
    ALTER TABLE orders
      ADD COLUMN IF NOT EXISTS shipping_method TEXT NOT NULL DEFAULT 'delivery',
      ADD COLUMN IF NOT EXISTS shipping_fee INTEGER NOT NULL DEFAULT 0,
      ADD COLUMN IF NOT EXISTS tracking TEXT NOT NULL DEFAULT '';
    CREATE TABLE IF NOT EXISTS settings (
      key   TEXT PRIMARY KEY,
      value JSONB NOT NULL
    );
    CREATE TABLE IF NOT EXISTS claims (
      id            SERIAL PRIMARY KEY,
      order_item_id INTEGER NOT NULL REFERENCES order_items(id),
      detail        TEXT NOT NULL,
      status        TEXT NOT NULL DEFAULT 'received',
      note          TEXT NOT NULL DEFAULT '',
      created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE UNIQUE INDEX IF NOT EXISTS one_open_claim ON claims (order_item_id)
      WHERE status NOT IN ('closed','rejected');
    CREATE TABLE IF NOT EXISTS events (
      id          SERIAL PRIMARY KEY,
      kind        TEXT NOT NULL,
      actor       TEXT NOT NULL,
      ref         TEXT NOT NULL DEFAULT '',
      detail      TEXT NOT NULL DEFAULT '',
      customer_id INTEGER,
      notify      TEXT NOT NULL DEFAULT '',
      created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS events_notify ON events (notify, customer_id, id);
    ALTER TABLE admins ADD COLUMN IF NOT EXISTS seen_event INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE customers ADD COLUMN IF NOT EXISTS seen_event INTEGER NOT NULL DEFAULT 0;
    CREATE TABLE IF NOT EXISTS claim_photos (
      id       SERIAL PRIMARY KEY,
      claim_id INTEGER NOT NULL REFERENCES claims(id) ON DELETE CASCADE,
      mime     TEXT NOT NULL,
      data     BYTEA NOT NULL
    );
  `);
}

// รูปและลำดับของแบนเนอร์สไลด์หน้าแรก
export async function migrateBanners(client) {
  await client.query(`
    ALTER TABLE banners
      ADD COLUMN IF NOT EXISTS image BYTEA,
      ADD COLUMN IF NOT EXISTS mime TEXT,
      ADD COLUMN IF NOT EXISTS image_rev INTEGER NOT NULL DEFAULT 0,
      ADD COLUMN IF NOT EXISTS show_text BOOLEAN NOT NULL DEFAULT TRUE,
      ADD COLUMN IF NOT EXISTS position INTEGER NOT NULL DEFAULT 0;
  `);
}
