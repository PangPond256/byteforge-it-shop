// ตารางสำหรับสมาชิก การพักเงิน และโปรโมชัน (รันซ้ำได้ ไม่ลบข้อมูลเดิม)
export async function migrateMembers(client) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS customers (
      id         SERIAL PRIMARY KEY,
      phone      TEXT NOT NULL UNIQUE,
      name       TEXT NOT NULL,
      address    TEXT NOT NULL DEFAULT '',
      password   TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS customer_sessions (
      token_hash  TEXT PRIMARY KEY,
      customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
      expires_at  TIMESTAMPTZ NOT NULL
    );
    -- เข้าสู่ระบบด้วยชื่อผู้ใช้ เบอร์โทรจึงไม่บังคับ บัญชีเดิมยังใช้เบอร์โทรเข้าได้
    ALTER TABLE customers ADD COLUMN IF NOT EXISTS username TEXT;
    ALTER TABLE customers ALTER COLUMN phone DROP NOT NULL;
    CREATE UNIQUE INDEX IF NOT EXISTS customers_username ON customers (lower(username));
    -- ลืมรหัสผ่าน: ลูกค้าส่งคำขอ ผู้ดูแลออกรหัสชั่วคราว แล้วต้องตั้งรหัสใหม่ตอนเข้าสู่ระบบ
    ALTER TABLE customers
      ADD COLUMN IF NOT EXISTS reset_requested_at TIMESTAMPTZ,
      ADD COLUMN IF NOT EXISTS must_change_password BOOLEAN NOT NULL DEFAULT FALSE,
      ADD COLUMN IF NOT EXISTS temp_password_expires TIMESTAMPTZ;
    ALTER TABLE products ADD COLUMN IF NOT EXISTS sale_price INTEGER CHECK (sale_price >= 0);
    ALTER TABLE orders
      ADD COLUMN IF NOT EXISTS customer_id INTEGER REFERENCES customers(id),
      ADD COLUMN IF NOT EXISTS held_at TIMESTAMPTZ,
      ADD COLUMN IF NOT EXISTS shipped_at TIMESTAMPTZ,
      ADD COLUMN IF NOT EXISTS problem TEXT NOT NULL DEFAULT '';
    CREATE TABLE IF NOT EXISTS payment_slips (
      order_id   INTEGER PRIMARY KEY REFERENCES orders(id) ON DELETE CASCADE,
      mime       TEXT NOT NULL,
      data       BYTEA NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    DELETE FROM customer_sessions WHERE expires_at < now();
  `);

  // สร้างแบนเนอร์ตัวอย่างครั้งเดียว (ถ้าผู้ดูแลลบหมด จะไม่สร้างกลับมา)
  const existing = await client.query(`SELECT 1 FROM information_schema.tables
    WHERE table_schema = current_schema() AND table_name = 'banners'`);
  if (existing.rowCount) return;
  await client.query(`CREATE TABLE banners (
    id       SERIAL PRIMARY KEY,
    title    TEXT NOT NULL,
    title_en TEXT NOT NULL DEFAULT '',
    body     TEXT NOT NULL DEFAULT '',
    body_en  TEXT NOT NULL DEFAULT '',
    link     TEXT NOT NULL DEFAULT '/products',
    active   BOOLEAN NOT NULL DEFAULT TRUE
  )`);
  await client.query(`INSERT INTO banners (title, title_en, body, body_en, link) VALUES
    ('จัดสเปคคอมตามงบ', 'Build a PC to your budget',
     'บอกว่าใช้ทำอะไรและมีงบเท่าไร ระบบเลือกชิ้นส่วนที่เข้ากันได้ให้', 'Tell us the use and budget; we pick compatible parts', '/build'),
    ('โอนแล้วร้านพักเงินไว้ก่อน', 'Your transfer is held until you confirm',
     'ร้านยังไม่นับเป็นรายได้จนกว่าคุณกดยืนยันว่าได้รับของ', 'It is not released to sales until you confirm receipt', '/products')`);
}
