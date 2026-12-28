// เนื้อหาหน้าร้านที่ผู้ดูแลแก้เอง: ป้ายโปรเล็ก เซตคอมของร้าน และบทความ (รันซ้ำได้)
export async function migrateContent(client) {
  await client.query(`
    -- มีแถว = ผู้ดูแลกำหนดช่องนั้นเอง ไม่มีแถว = ระบบเลือกให้
    CREATE TABLE IF NOT EXISTS promo_tiles (
      slot      INTEGER PRIMARY KEY CHECK (slot BETWEEN 1 AND 3),
      title     TEXT NOT NULL,
      title_en  TEXT NOT NULL DEFAULT '',
      label     TEXT NOT NULL DEFAULT '',
      label_en  TEXT NOT NULL DEFAULT '',
      link      TEXT NOT NULL,
      image     BYTEA,
      mime      TEXT,
      image_rev INTEGER NOT NULL DEFAULT 0
    );
    -- ฐานข้อมูลเดิมมีแค่ 2 ช่อง ขยายเป็น 3
    ALTER TABLE promo_tiles DROP CONSTRAINT IF EXISTS promo_tiles_slot_check;
    ALTER TABLE promo_tiles ADD CONSTRAINT promo_tiles_slot_check CHECK (slot BETWEEN 1 AND 3);
    CREATE TABLE IF NOT EXISTS pc_sets (
      id      SERIAL PRIMARY KEY,
      name    TEXT NOT NULL,
      name_en TEXT NOT NULL DEFAULT '',
      note    TEXT NOT NULL DEFAULT '',
      note_en TEXT NOT NULL DEFAULT '',
      parts   JSONB NOT NULL,
      active  BOOLEAN NOT NULL DEFAULT TRUE
    );
    CREATE TABLE IF NOT EXISTS articles (
      id         SERIAL PRIMARY KEY,
      title      TEXT NOT NULL,
      title_en   TEXT NOT NULL DEFAULT '',
      body       TEXT NOT NULL,
      body_en    TEXT NOT NULL DEFAULT '',
      active     BOOLEAN NOT NULL DEFAULT TRUE,
      image      BYTEA,
      mime       TEXT,
      image_rev  INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  `);
}
