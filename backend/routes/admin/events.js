import { integer } from '../../lib/validate.js';
import { adminInbox, listEvents } from '../../services/events.js';

export function eventRoutes(router, db) {
  router.get('/events', async (req, res) => res.json(await listEvents(db)));

  router.get('/notifications', async (req, res) => res.json(await adminInbox(db)));

  router.post('/notifications/seen', async (req, res) => {
    await db.pool.query('UPDATE admins SET seen_event = GREATEST(seen_event, $1)',
      [integer(req.body.upTo, ['รหัสการแจ้งเตือน', 'notification id'])]);
    res.json({ ok: true });
  });
}
