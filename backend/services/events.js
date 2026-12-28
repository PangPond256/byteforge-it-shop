// บันทึกเหตุการณ์ของระบบ: ใช้เป็นประวัติในหลังบ้าน และเป็นการแจ้งเตือนที่กระดิ่ง
const LIMIT = 30;

// to = ใครต้องได้รับแจ้งเตือน: 'admin', 'customer' หรือไม่ระบุ (บันทึกไว้เฉย ๆ)
export async function logEvent(client, { kind, actor, ref = '', detail = '', customerId = null, to = '' }) {
  await client.query(`INSERT INTO events (kind, actor, ref, detail, customer_id, notify)
    VALUES ($1,$2,$3,$4,$5,$6)`, [kind, actor, ref, String(detail).slice(0, 300), customerId, to]);
}

export const listEvents = (db) => db.all('SELECT * FROM events ORDER BY id DESC LIMIT 300');

async function inbox(db, where, args, seen) {
  const items = await db.all(`SELECT id, kind, ref, detail, created_at FROM events WHERE ${where} ORDER BY id DESC LIMIT ${LIMIT}`, args);
  const { unread } = await db.get(`SELECT COUNT(*)::int AS unread FROM events WHERE ${where} AND id > $${args.length + 1}`, [...args, seen]);
  return { items: items.map((e) => ({ ...e, unread: e.id > seen })), unread };
}

export async function adminInbox(db) {
  const { seen } = await db.get('SELECT COALESCE(MAX(seen_event), 0) AS seen FROM admins');
  return inbox(db, "notify = 'admin'", [], seen);
}

export const customerInbox = (db, customer) =>
  inbox(db, "notify = 'customer' AND customer_id = $1", [customer.id], customer.seen_event);
