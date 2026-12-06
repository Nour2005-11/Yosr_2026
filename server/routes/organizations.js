/**
 * يُسَر — إدارة المؤسسات
 * GET    /api/organizations?status=&q=&page=
 * GET    /api/organizations/:id
 * POST   /api/organizations
 * PATCH  /api/organizations/:id
 * PATCH  /api/organizations/:id/status   { status, note }
 */
const router = require('express').Router();
const { query, audit } = require('../db');
const { requireAuth, requireRole } = require('../auth');

const ORG_TYPES = ['ngo', 'rehab_center', 'school', 'employer', 'gov'];
const STATUSES = ['pending', 'verified', 'rejected', 'suspended'];

/* قائمة المؤسسات */
router.get('/', requireAuth, async (req, res) => {
  const { status, q } = req.query;
  const page = Math.max(1, Number(req.query.page || 1));
  const per = Math.min(50, Math.max(5, Number(req.query.per || 20)));

  const where = ['o.id IS NOT NULL'];
  const params = [];
  if (status && STATUSES.includes(status)) {
    params.push(status);
    where.push(`o.status = $${params.length}`);
  }
  if (q) {
    params.push(`%${q}%`);
    where.push(`(o.name ILIKE $${params.length} OR o.city ILIKE $${params.length} OR o.email ILIKE $${params.length})`);
  }
  const whereSql = where.join(' AND ');

  const total = await query(`SELECT count(*)::int AS n FROM organizations o WHERE ${whereSql}`, params);
  params.push(per, (page - 1) * per);

  const rows = await query(
    `SELECT o.id, o.name, o.slug, o.org_type, o.city, o.phone, o.email,
            o.status, o.license_no, o.created_at, o.verified_at,
            g.name_ar AS governorate,
            (SELECT count(*)::int FROM cases c WHERE c.org_id = o.id) AS cases_count,
            (SELECT count(*)::int FROM opportunities p WHERE p.org_id = o.id) AS opportunities_count
       FROM organizations o
       LEFT JOIN governorates g ON g.id = o.governorate_id
      WHERE ${whereSql}
      ORDER BY o.created_at DESC
      LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );

  res.json({ total: total.rows[0].n, page, per, rows: rows.rows });
});

/* مؤسسة واحدة */
router.get('/:id', requireAuth, async (req, res) => {
  const r = await query(
    `SELECT o.*, g.name_ar AS governorate
       FROM organizations o LEFT JOIN governorates g ON g.id = o.governorate_id
      WHERE o.id = $1`,
    [req.params.id]
  );
  if (!r.rows[0]) return res.status(404).json({ error: 'المؤسسة غير موجودة' });

  const services = await query(
    `SELECT s.id, s.title, c.name_ar AS category
       FROM org_services s LEFT JOIN service_categories c ON c.id = s.category_id
      WHERE s.org_id = $1`,
    [req.params.id]
  );
  res.json({ ...r.rows[0], services: services.rows });
});

/* إنشاء مؤسسة (تبدأ pending دائماً) */
router.post('/', requireAuth, async (req, res) => {
  const b = req.body || {};
  const errors = [];
  if (!b.name || String(b.name).trim().length < 3) errors.push('اسم المؤسسة مطلوب (3 أحرف على الأقل)');
  if (!b.slug || !/^[a-z0-9-]{3,60}$/.test(String(b.slug))) errors.push('الرابط المختصر يجب أن يكون حروفاً إنجليزية صغيرة وأرقاماً وشرطات');
  if (b.org_type && !ORG_TYPES.includes(b.org_type)) errors.push('نوع المؤسسة غير صحيح');
  if (b.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(b.email)) errors.push('البريد الإلكتروني غير صحيح');
  if (errors.length) return res.status(400).json({ error: errors[0], errors });

  try {
    const r = await query(
      `INSERT INTO organizations
         (name, slug, org_type, license_no, governorate_id, city, address, phone, email, website, about, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'pending')
       RETURNING id, name, slug, status, created_at`,
      [
        String(b.name).trim(),
        String(b.slug).trim(),
        b.org_type || 'ngo',
        b.license_no || null,
        b.governorate_id || null,
        b.city || null,
        b.address || null,
        b.phone || null,
        b.email || null,
        b.website || null,
        b.about || null,
      ]
    );
    await audit({
      actorId: req.session.user.id,
      action: 'organization.create',
      entityType: 'organization',
      entityId: r.rows[0].id,
      after: r.rows[0],
      req,
    });
    res.status(201).json(r.rows[0]);
  } catch (e) {
    if (e.code === '23505') return res.status(409).json({ error: 'الرابط المختصر مستخدم بالفعل، اختاري غيره' });
    throw e;
  }
});

/* تعديل بيانات */
router.patch('/:id', requireAuth, requireRole('admin'), async (req, res) => {
  const allowed = ['name', 'org_type', 'license_no', 'governorate_id', 'city', 'address', 'phone', 'email', 'website', 'about'];
  const sets = [];
  const params = [];
  for (const key of allowed) {
    if (key in req.body) {
      params.push(req.body[key] || null);
      sets.push(`${key} = $${params.length}`);
    }
  }
  if (!sets.length) return res.status(400).json({ error: 'لا يوجد ما يُعدّل' });
  params.push(req.params.id);

  const r = await query(
    `UPDATE organizations SET ${sets.join(', ')} WHERE id = $${params.length} RETURNING id, name`,
    params
  );
  if (!r.rows[0]) return res.status(404).json({ error: 'المؤسسة غير موجودة' });
  await audit({
    actorId: req.session.user.id,
    action: 'organization.update',
    entityType: 'organization',
    entityId: req.params.id,
    after: req.body,
    req,
  });
  res.json(r.rows[0]);
});

/* تغيير الحالة: اعتماد / رفض / تعليق */
router.patch('/:id/status', requireAuth, requireRole('admin'), async (req, res) => {
  const { status, note } = req.body || {};
  if (!STATUSES.includes(status)) return res.status(400).json({ error: 'حالة غير صحيحة' });
  if (status === 'rejected' && !note) return res.status(400).json({ error: 'سبب الرفض مطلوب' });

  const before = await query('SELECT id, name, status FROM organizations WHERE id = $1', [req.params.id]);
  if (!before.rows[0]) return res.status(404).json({ error: 'المؤسسة غير موجودة' });

  const r = await query(
    `UPDATE organizations
        SET status = $1::org_status,
            verified_by = CASE WHEN $1 = 'verified' THEN $2 ELSE verified_by END,
            verified_at = CASE WHEN $1 = 'verified' THEN now() ELSE verified_at END,
            rejection_note = CASE WHEN $1 = 'rejected' THEN $3 ELSE rejection_note END
      WHERE id = $4
      RETURNING id, name, status, verified_at`,
    [status, req.session.user.id, note || null, req.params.id]
  );

  await audit({
    actorId: req.session.user.id,
    action: `organization.${status}`,
    entityType: 'organization',
    entityId: req.params.id,
    reason: note || null,
    before: before.rows[0],
    after: r.rows[0],
    req,
  });
  res.json(r.rows[0]);
});

module.exports = router;
