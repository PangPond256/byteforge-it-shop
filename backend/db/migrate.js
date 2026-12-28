// ปรับฐานข้อมูลรุ่นเดิมให้ทันรุ่นใหม่ โดยไม่ลบข้อมูล (รันซ้ำได้)
import { DETAILS, ENGLISH } from './seed.js';

export async function migrate(client) {
  const hasColumn = async (table, column) => (await client.query(
    `SELECT 1 FROM information_schema.columns
     WHERE table_schema = current_schema() AND table_name = $1 AND column_name = $2`,
    [table, column])).rowCount > 0;

  if (!(await hasColumn('products', 'specs'))) {
    await client.query(`ALTER TABLE products
      ADD COLUMN description TEXT NOT NULL DEFAULT '',
      ADD COLUMN specs JSONB NOT NULL DEFAULT '[]',
      ADD COLUMN igpu BOOLEAN NOT NULL DEFAULT FALSE`);
    for (const [sku, [description, specs, igpu = false]] of Object.entries(DETAILS)) {
      await client.query('UPDATE products SET description=$1, specs=$2, igpu=$3 WHERE sku=$4',
        [description, JSON.stringify(specs), igpu, sku]);
    }
    // ยอดยกมา เพื่อให้ประวัติสต็อกรวมกันเท่ากับสต็อกปัจจุบัน
    await client.query(`INSERT INTO stock_moves (product_id, change, reason)
      SELECT p.id, p.stock - COALESCE(SUM(m.change), 0), 'ยอดยกมา'
      FROM products p LEFT JOIN stock_moves m ON m.product_id = p.id
      GROUP BY p.id HAVING p.stock <> COALESCE(SUM(m.change), 0)`);
  }

  if (!(await hasColumn('orders', 'paid_at'))) {
    await client.query('ALTER TABLE orders ADD COLUMN paid_at TIMESTAMPTZ');
    await client.query(
      "UPDATE orders SET paid_at = created_at WHERE status IN ('paid','shipped','completed')");
  }

  if (!(await hasColumn('products', 'specs_en'))) {
    await client.query(`ALTER TABLE products
      ADD COLUMN description_en TEXT NOT NULL DEFAULT '',
      ADD COLUMN specs_en JSONB NOT NULL DEFAULT '[]'`);
    for (const [sku, [description, specs]] of Object.entries(ENGLISH)) {
      await client.query('UPDATE products SET description_en=$1, specs_en=$2 WHERE sku=$3',
        [description, JSON.stringify(specs), sku]);
    }
  }

  // บทสนทนากับผู้ช่วย AI
  await client.query(`CREATE TABLE IF NOT EXISTS chat_messages (
    id         SERIAL PRIMARY KEY,
    session    TEXT NOT NULL,
    role       TEXT NOT NULL,
    content    TEXT NOT NULL,
    cards      INTEGER[] NOT NULL DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`);
  await client.query('CREATE INDEX IF NOT EXISTS chat_session ON chat_messages (session, id)');
  await client.query("DELETE FROM chat_messages WHERE created_at < now() - interval '30 days'");

  await client.query(`CREATE TABLE IF NOT EXISTS product_images (
    id         SERIAL PRIMARY KEY,
    product_id INTEGER NOT NULL REFERENCES products(id),
    mime       TEXT NOT NULL,
    data       BYTEA NOT NULL
  )`);
  // ที่มาของรูปประกอบจากภายนอก (ว่าง = รูปที่ร้านอัปโหลดเอง)
  await client.query(`ALTER TABLE product_images
    ADD COLUMN IF NOT EXISTS credit TEXT NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS source TEXT NOT NULL DEFAULT ''`);
}
