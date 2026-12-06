/**
 * يُسَر — إدارة الأخبار
 * GET    /api/news?status=&q=
 * POST   /api/news            { title, excerpt, body, cover_url, status }
 * PATCH  /api/news/:id        { title?, excerpt?, body?, cover_url?, status? }
 * DELETE /api/news/:id
 *
 * عند نشر خبر لأول مرة: إشعار داخلي لكل المستخدمين النشطين (ما عدا الناشر).
 */
const router = require('express').Router();
const { query, audit } = require('../db');
const { requireAuth, requireRole } = require('../auth');

const STATUSES = ['draft', 'published', 'archived'];

function makeSlug() {
  return 'n-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
}

/* إشعار كل المستخدمين النشطين */
async function notifyEveryone(post, actorId) {
  const r = await query(
    `INSERT INTO notifications (user_id, title, body, link, channel, sent_at)
     SELECT u.id, $1, $2, $3, 'in_app', now()
       FROM users u
      WHERE u.deleted_at IS NULL AND u.status = 'active' AND u.id <> $4`,
    [post.title, post.excerpt || '', '/updates.html#' + post.slug, actorId]
  );
  return r.rowCount;
}

/* قائمة الأخبار للوحة */
router.get('/', requireAuth, async (req, res) => {
  const { status, q } = req.query;
  const where = ['1=1'];
  const params = [];
  if (status && STATUSES.includes(status)) {
    params.push(status);
    where.push(`n.status = $${params.length}`);
  }
  if (q) {
    params.push(`%${q}%`);
    where.push(`(n.title ILIKE $${params.length} OR n.excerpt ILIKE $${params.length})`);
  }
  const r = await query(
    `SELECT n.id, n.slug, n.title, n.excerpt, n.body, n.cover_url, n.status,
            n.published_at, n.created_at, n.updated_at,
            u.full_name AS author
       FROM news n LEFT JOIN users u ON u.id = n.author_id
      WHERE ${where.join(' AND ')}
      ORDER BY n.created_at DESC
      LIMIT 100`,
    params
  );
  res.json({ rows: r.rows });
});

/* إنشاء خبر */
router.post('/', requireAuth, requireRole('admin'), async (req, res) => {
  const { title, excerpt, body, cover_url } = req.body || {};
  const status = STATUSES.includes(req.body.status) ? req.body.status : 'draft';
  if (!title || !title.trim()) return res.status(400).json({ error: 'عنوان الخبر مطلوب' });

  const slug = makeSlug();
  const r = await query(
    `INSERT INTO news (slug, title, excerpt, body, cover_url, status, author_id, published_at)
     VALUES ($1, $2, $3, $4, $5, $6::content_status, $7, CASE WHEN $6::text = 'published' THEN now() ELSE NULL END)
     RETURNING *`,
    [slug, title.trim(), excerpt || null, body || null, cover_url || null, status, req.session.user.id]
  );
  const post = r.rows[0];

  let notified = 0;
  if (status === 'published') notified = await notifyEveryone(post, req.session.user.id);

  await audit({
    actorId: req.session.user.id, action: 'news.create', entityType: 'news', entityId: post.id,
    after: { title: post.title, status, notified }, req,
  });
  res.status(201).json({ ...post, notified });
});

/* تعديل / نشر / أرشفة */
router.patch('/:id', requireAuth, requireRole('admin'), async (req, res) => {
  const before = (await query('SELECT * FROM news WHERE id = $1', [req.params.id])).rows[0];
  if (!before) return res.status(404).json({ error: 'الخبر غير موجود' });

  const status = STATUSES.includes(req.body.status) ? req.body.status : before.status;
  const fields = {
    title: req.body.title !== undefined ? String(req.body.title).trim() : before.title,
    excerpt: req.body.excerpt !== undefined ? req.body.excerpt : before.excerpt,
    body: req.body.body !== undefined ? req.body.body : before.body,
    cover_url: req.body.cover_url !== undefined ? req.body.cover_url : before.cover_url,
  };
  if (!fields.title) return res.status(400).json({ error: 'عنوان الخبر مطلوب' });

  const firstPublish = status === 'published' && before.status !== 'published';
  const r = await query(
    `UPDATE news
        SET title = $2, excerpt = $3, body = $4, cover_url = $5, status = $6::content_status,
            published_at = CASE WHEN $6::text = 'published' AND published_at IS NULL THEN now()
                                WHEN $6::text <> 'published' THEN NULL
                                ELSE published_at END
      WHERE id = $1
      RETURNING *`,
    [before.id, fields.title, fields.excerpt, fields.body, fields.cover_url, status]
  );
  const post = r.rows[0];

  let notified = 0;
  if (firstPublish) notified = await notifyEveryone(post, req.session.user.id);

  await audit({
    actorId: req.session.user.id, action: 'news.update', entityType: 'news', entityId: post.id,
    before: { title: before.title, status: before.status },
    after: { title: post.title, status, notified }, req,
  });
  res.json({ ...post, notified });
});

/* حذف */
router.delete('/:id', requireAuth, requireRole('admin'), async (req, res) => {
  const before = (await query('SELECT id, title, slug FROM news WHERE id = $1', [req.params.id])).rows[0];
  if (!before) return res.status(404).json({ error: 'الخبر غير موجود' });
  await query('DELETE FROM news WHERE id = $1', [before.id]);
  await audit({
    actorId: req.session.user.id, action: 'news.delete', entityType: 'news', entityId: before.id,
    before: { title: before.title }, req,
  });
  res.json({ ok: true });
});

module.exports = router;
