/**
 * يُسَر — إشعارات المستخدم الحالي
 * GET   /api/notifications        آخر 30 إشعاراً + عدد غير المقروء
 * PATCH /api/notifications/:id/read
 * POST  /api/notifications/read-all
 */
const router = require('express').Router();
const { query } = require('../db');
const { requireAuth } = require('../auth');

router.get('/', requireAuth, async (req, res) => {
  const uid = req.session.user.id;
  const rows = await query(
    `SELECT id, title, body, link, read_at, created_at
       FROM notifications
      WHERE user_id = $1 AND channel = 'in_app'
      ORDER BY created_at DESC
      LIMIT 30`,
    [uid]
  );
  const unread = await query(
    `SELECT count(*)::int AS n FROM notifications WHERE user_id = $1 AND read_at IS NULL`,
    [uid]
  );
  res.json({ rows: rows.rows, unread: unread.rows[0].n });
});

router.patch('/:id/read', requireAuth, async (req, res) => {
  await query(
    `UPDATE notifications SET read_at = COALESCE(read_at, now())
      WHERE id = $1 AND user_id = $2`,
    [req.params.id, req.session.user.id]
  );
  res.json({ ok: true });
});

router.post('/read-all', requireAuth, async (req, res) => {
  const r = await query(
    `UPDATE notifications SET read_at = now() WHERE user_id = $1 AND read_at IS NULL`,
    [req.session.user.id]
  );
  res.json({ ok: true, updated: r.rowCount });
});

module.exports = router;
