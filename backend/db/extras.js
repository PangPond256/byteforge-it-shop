// คูปองส่วนลดและรีวิวสินค้า (รันซ้ำได้ เพิ่มอย่างเดียว ไม่แตะข้อมูลเดิม)
export async function migrateExtras(client) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS coupons (
      code         TEXT PRIMARY KEY,
      type         TEXT NOT NULL,             -- 'percent' | 'baht'
      value        INTEGER NOT NULL CHECK (value > 0),
      min_total    INTEGER NOT NULL DEFAULT 0,
      max_discount INTEGER NOT NULL DEFAULT 0, -- 0 = ไม่จำกัด (ใช้กับแบบเปอร์เซ็นต์)
      usage_limit  INTEGER NOT NULL DEFAULT 0, -- 0 = ไม่จำกัด
      expires_on   DATE,
      public       BOOLEAN NOT NULL DEFAULT TRUE,
      active       BOOLEAN NOT NULL DEFAULT TRUE,
      created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    ALTER TABLE orders
      ADD COLUMN IF NOT EXISTS coupon TEXT NOT NULL DEFAULT '',
      ADD COLUMN IF NOT EXISTS discount INTEGER NOT NULL DEFAULT 0;
    -- เลขที่ใบเสร็จ ออกครั้งแรกที่มีคนเปิดใบเสร็จ แล้วใช้เลขเดิมตลอด
    CREATE SEQUENCE IF NOT EXISTS receipt_seq;
    ALTER TABLE orders ADD COLUMN IF NOT EXISTS receipt_no INTEGER;
    CREATE TABLE IF NOT EXISTS reviews (
      id         SERIAL PRIMARY KEY,
      product_id INTEGER NOT NULL REFERENCES products(id),
      order_id   INTEGER NOT NULL REFERENCES orders(id),
      name       TEXT NOT NULL,
      rating     INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
      comment    TEXT NOT NULL DEFAULT '',
      hidden     BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      UNIQUE (order_id, product_id)
    );
  `);
}
