/**
 * يُسَر — منشورات المجتمع
 * GET    /api/community?kind=&gov=&mine=
 * POST   /api/community   { kind, title, body, support_types[], governorate_id, image_url, visibility }
 * PATCH  /api/community/:id
 * DELETE /api/community/:id   (صاحب المنشور أو أدمن)
 */
const router = require('express').Router();
const { query, audit } = require('../db');
const { requireAuth } = require('../auth');

const KINDS = ['work', 'support', 'news'];
const SUPPORT_TYPES = ['financial', 'equipment', 'medical', 'education', 'transport', 'housing', 'employment', 'companionship'];
const VISIBILITY = ['public', 'organizations', 'private'];

function isStaff(user) {
  return (user.roles || []).some((r) => ['admin', 'dpo'].includes(r));
}

/* قائمة المنشورات */
router.get('/', requireAuth, async (req, res) => {
  const me = req.session.user;
  const staff = isStaff(me);
  const org = (me.roles || []).includes('org_admin');

  const where = ["p.status = 'published'"];
  const params = [];

  /* الخصوصية: العام للجميع، "للمؤسسات" للمؤسسات والفريق، والخاصة لصاحبها */
  if (!staff && !org) {
    params.push(me.id);
    where.push(`(p.visibility = 'public' OR p.author_id = $${params.length})`);
  }

  if (KINDS.includes(req.query.kind)) {
    params.push(req.query.kind);
    where.push(`p.kind = $${params.length}`);
  }
  if (req.query.gov) {
    params.push(Number(req.query.gov));
    where.push(`p.governorate_id = $${params.length}`);
  }
  if (req.query.mine === '1') {
    params.push(me.id);
    where.push(`p.author_id = $${params.length}`);
  }

  const r = await query(
    `SELECT p.id, p.kind, p.title, p.body, p.support_types, p.image_url, p.visibility,
            p.created_at, p.author_id,
            u.full_name AS author_name, u.avatar_url AS author_avatar,
            g.name_ar AS governorate
       FROM community_posts p
       JOIN users u ON u.id = p.author_id
       LEFT JOIN governorates g ON g.id = p.governorate_id
      WHERE ${where.join(' AND ')}
      ORDER BY p.created_at DESC
      LIMIT 60`,
    params
  );
  res.json({ rows: r.rows, me: me.id });
});

/* نشر منشور */
router.post('/', requireAuth, async (req, res) => {
  const { kind, title, body, support_types, governorate_id, image_url, visibility } = req.body || {};
  if (!KINDS.includes(kind)) return res.status(400).json({ error: 'اختاري نوع المنشور' });
  if (!body || String(body).trim().length < 20) {
    return res.status(400).json({ error: 'اكتبي تفاصيل أوضح (20 حرفاً على الأقل)' });
  }
  const types = Array.isArray(support_types) ? support_types.filter((t) => SUPPORT_TYPES.includes(t)) : [];
  const vis = VISIBILITY.includes(visibility) ? visibility : 'public';

  const r = await query(
    `INSERT INTO community_posts
       (author_id, kind, title, body, support_types, governorate_id, image_url, visibility)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8::visibility_level)
     RETURNING *`,
    [req.session.user.id, kind, title || null, String(body).trim(), types,
      governorate_id || null, image_url || null, vis]
  );
  await audit({
    actorId: req.session.user.id, action: 'post.create', entityType: 'community_post',
    entityId: r.rows[0].id, after: { kind, visibility: vis }, req,
  });
  res.status(201).json(r.rows[0]);
});

/* تعديل */
router.patch('/:id', requireAuth, async (req, res) => {
  const before = (await query('SELECT * FROM community_posts WHERE id = $1', [req.params.id])).rows[0];
  if (!before) return res.status(404).json({ error: 'المنشور غير موجود' });
  if (before.author_id !== req.session.user.id && !isStaff(req.session.user)) {
    return res.status(403).json({ error: 'ما بتقدري تعدلي منشور غيرك' });
  }

  const kind = KINDS.includes(req.body.kind) ? req.body.kind : before.kind;
  const vis = VISIBILITY.includes(req.body.visibility) ? req.body.visibility : before.visibility;
  const types = Array.isArray(req.body.support_types)
    ? req.body.support_types.filter((t) => SUPPORT_TYPES.includes(t))
    : before.support_types;
  const body = req.body.body !== undefined ? String(req.body.body).trim() : before.body;
  if (body.length < 20) return res.status(400).json({ error: 'النص قصير كتير' });

  const r = await query(
    `UPDATE community_posts
        SET kind = $2, title = $3, body = $4, support_types = $5,
            governorate_id = $6, image_url = $7, visibility = $8::visibility_level
      WHERE id = $1 RETURNING *`,
    [before.id, kind, req.body.title !== undefined ? req.body.title : before.title, body, types,
      req.body.governorate_id !== undefined ? req.body.governorate_id : before.governorate_id,
      req.body.image_url !== undefined ? req.body.image_url : before.image_url, vis]
  );
  res.json(r.rows[0]);
});

/* حذف ناعم */
router.delete('/:id', requireAuth, async (req, res) => {
  const before = (await query('SELECT id, author_id, title FROM community_posts WHERE id = $1', [req.params.id])).rows[0];
  if (!before) return res.status(404).json({ error: 'المنشور غير موجود' });
  if (before.author_id !== req.session.user.id && !isStaff(req.session.user)) {
    return res.status(403).json({ error: 'ما بتقدري تحذفي منشور غيرك' });
  }
  await query("UPDATE community_posts SET status = 'removed' WHERE id = $1", [before.id]);
  await audit({
    actorId: req.session.user.id, action: 'post.delete', entityType: 'community_post',
    entityId: before.id, before: { title: before.title }, req,
  });
  res.json({ ok: true });
});

module.exports = { router, KINDS, SUPPORT_TYPES };
