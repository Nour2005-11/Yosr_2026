/**
 * يُسَر — بوابات المستخدمين
 * المستفيد يرى ملفه وحالاته ويقدّم طلبات دعم.
 * المؤسسة ترى ملفها، تنشر فرصاً، وتتابع الحالات المسندة إليها.
 */
const router = require('express').Router();
const { query, audit } = require('../db');
const { requireAuth, requireRole } = require('../auth');

/* ---------------- المستفيد ---------------- */

async function myBeneficiary(userId) {
  const r = await query(
    `SELECT b.*, g.name_ar AS governorate
       FROM beneficiaries b LEFT JOIN governorates g ON g.id = b.governorate_id
      WHERE b.user_id = $1 AND b.deleted_at IS NULL LIMIT 1`,
    [userId]
  );
  return r.rows[0] || null;
}

router.get('/me', requireAuth, async (req, res) => {
  const b = await myBeneficiary(req.session.user.id);
  if (!b) return res.status(404).json({ error: 'لا يوجد ملف مستفيد مرتبط بحسابك' });

  const cases = await query(
    `SELECT c.id, c.code, c.title, c.status, c.priority, c.created_at, c.closed_at,
            cat.name_ar AS category, o.name AS org_name,
            (SELECT json_agg(json_build_object('status', e.new_status, 'type', e.event_type, 'at', e.created_at, 'note', e.note)
                             ORDER BY e.created_at)
               FROM case_events e WHERE e.case_id = c.id) AS events
       FROM cases c
       LEFT JOIN service_categories cat ON cat.id = c.category_id
       LEFT JOIN organizations o ON o.id = c.org_id
      WHERE c.beneficiary_id = $1 AND c.deleted_at IS NULL
      ORDER BY c.created_at DESC`,
    [b.id]
  );
  const needs = await query(
    `SELECT id, need_type, description, is_public, created_at FROM support_needs
      WHERE beneficiary_id = $1 ORDER BY created_at DESC`,
    [b.id]
  );
  res.json({ beneficiary: b, cases: cases.rows, needs: needs.rows });
});

router.patch('/me', requireAuth, async (req, res) => {
  const b = await myBeneficiary(req.session.user.id);
  if (!b) return res.status(404).json({ error: 'لا يوجد ملف مستفيد' });

  const allowed = ['phone', 'city', 'governorate_id', 'public_headline', 'visibility', 'functional_notes', 'birth_date', 'gender'];
  const sets = [];
  const params = [];
  for (const key of allowed) {
    if (key in req.body) {
      params.push(req.body[key] === '' ? null : req.body[key]);
      sets.push(`${key} = $${params.length}`);
    }
  }
  if (!sets.length) return res.status(400).json({ error: 'لا يوجد ما يُحدَّث' });
  params.push(b.id);

  const r = await query(
    `UPDATE beneficiaries SET ${sets.join(', ')}, updated_at = now()
      WHERE id = $${params.length} RETURNING id, visibility, city, phone, public_headline`,
    params
  );
  await audit({
    actorId: req.session.user.id,
    action: 'beneficiary.self_update',
    entityType: 'beneficiary',
    entityId: b.id,
    after: req.body,
    req,
  });
  res.json(r.rows[0]);
});

/* طلب دعم = حالة جديدة */
router.post('/requests', requireAuth, async (req, res) => {
  const b = await myBeneficiary(req.session.user.id);
  if (!b) return res.status(404).json({ error: 'لا يوجد ملف مستفيد' });

  const { title, description, category_id, priority } = req.body || {};
  if (!title || String(title).trim().length < 5) return res.status(400).json({ error: 'اكتب عنواناً واضحاً للطلب' });
  if (!description || String(description).trim().length < 15) return res.status(400).json({ error: 'اشرح احتياجك بتفصيل أكبر' });

  const c = await query(
    `INSERT INTO cases (beneficiary_id, opened_by, category_id, title, description, priority, status, source)
     VALUES ($1, $2, $3, $4, $5, $6, 'new', 'web')
     RETURNING id, code, title, status, created_at`,
    [b.id, req.session.user.id, category_id || null, title.trim(), description.trim(),
      ['low', 'normal', 'high', 'urgent'].includes(priority) ? priority : 'normal']
  );
  await audit({
    actorId: req.session.user.id,
    action: 'case.create',
    entityType: 'case',
    entityId: c.rows[0].id,
    after: { code: c.rows[0].code },
    req,
  });
  res.status(201).json(c.rows[0]);
});

/* ---------------- المؤسسة ---------------- */

async function myOrg(userId) {
  const r = await query(
    `SELECT o.*, m.role_in_org, g.name_ar AS governorate
       FROM org_members m JOIN organizations o ON o.id = m.org_id
       LEFT JOIN governorates g ON g.id = o.governorate_id
      WHERE m.user_id = $1 ORDER BY m.joined_at LIMIT 1`,
    [userId]
  );
  return r.rows[0] || null;
}

router.get('/org', requireAuth, requireRole('org_admin', 'admin'), async (req, res) => {
  const o = await myOrg(req.session.user.id);
  if (!o) return res.status(404).json({ error: 'لا توجد مؤسسة مرتبطة بحسابك' });

  const stats = await query(
    `SELECT
      (SELECT count(*)::int FROM org_services WHERE org_id = $1 AND is_active)        AS services,
      (SELECT count(*)::int FROM opportunities WHERE org_id = $1)                     AS opportunities,
      (SELECT count(*)::int FROM opportunities WHERE org_id = $1 AND status = 'open') AS opportunities_open,
      (SELECT count(*)::int FROM cases WHERE org_id = $1 AND deleted_at IS NULL)      AS cases,
      (SELECT count(*)::int FROM cases WHERE org_id = $1 AND status IN ('new','under_review','assigned','in_progress')) AS cases_open`,
    [o.id]
  );
  const opps = await query(
    `SELECT id, title, type, description, is_remote, work_schedule, deadline, status, seats, created_at
       FROM opportunities WHERE org_id = $1 ORDER BY created_at DESC`,
    [o.id]
  );
  const cases = await query(
    `SELECT c.id, c.code, c.title, c.status, c.priority, c.created_at,
            b.full_name AS beneficiary, g.name_ar AS governorate, cat.name_ar AS category
       FROM cases c
       JOIN beneficiaries b ON b.id = c.beneficiary_id
       LEFT JOIN governorates g ON g.id = b.governorate_id
       LEFT JOIN service_categories cat ON cat.id = c.category_id
      WHERE c.org_id = $1 AND c.deleted_at IS NULL
      ORDER BY c.created_at DESC LIMIT 50`,
    [o.id]
  );
  res.json({ organization: o, stats: stats.rows[0], opportunities: opps.rows, cases: cases.rows });
});

router.patch('/org', requireAuth, requireRole('org_admin'), async (req, res) => {
  const o = await myOrg(req.session.user.id);
  if (!o) return res.status(404).json({ error: 'لا توجد مؤسسة مرتبطة بحسابك' });

  const allowed = ['about', 'phone', 'email', 'website', 'city', 'governorate_id', 'address', 'logo_url'];
  const sets = [];
  const params = [];
  for (const key of allowed) {
    if (key in req.body) {
      params.push(req.body[key] || null);
      sets.push(`${key} = $${params.length}`);
    }
  }
  if (!sets.length) return res.status(400).json({ error: 'لا يوجد ما يُحدَّث' });
  params.push(o.id);
  const r = await query(
    `UPDATE organizations SET ${sets.join(', ')}, updated_at = now() WHERE id = $${params.length}
     RETURNING id, name, about, phone, email`,
    params
  );
  await audit({ actorId: req.session.user.id, action: 'organization.self_update', entityType: 'organization', entityId: o.id, after: req.body, req });
  res.json(r.rows[0]);
});

router.post('/org/opportunities', requireAuth, requireRole('org_admin'), async (req, res) => {
  const o = await myOrg(req.session.user.id);
  if (!o) return res.status(404).json({ error: 'لا توجد مؤسسة مرتبطة بحسابك' });
  if (o.status !== 'verified') return res.status(403).json({ error: 'لا يمكن نشر الفرص قبل اعتماد المؤسسة' });

  const b = req.body || {};
  if (!b.title || String(b.title).trim().length < 4) return res.status(400).json({ error: 'عنوان الفرصة مطلوب' });

  const r = await query(
    `INSERT INTO opportunities
       (org_id, title, type, description, requirements, governorate_id, is_remote, work_schedule,
        salary_min, salary_max, currency, accessibility_notes, seats, deadline, status, created_by)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'ILS',$11,$12,$13,'open',$14)
     RETURNING id, title, status`,
    [
      o.id, b.title.trim(), b.type || 'job', b.description || null, b.requirements || null,
      b.governorate_id || null, !!b.is_remote, b.work_schedule || null,
      b.salary_min || null, b.salary_max || null, b.accessibility_notes || null,
      b.seats || null, b.deadline || null, req.session.user.id,
    ]
  );
  await audit({ actorId: req.session.user.id, action: 'opportunity.create', entityType: 'opportunity', entityId: r.rows[0].id, req });
  res.status(201).json(r.rows[0]);
});

router.patch('/org/opportunities/:id/status', requireAuth, requireRole('org_admin'), async (req, res) => {
  const o = await myOrg(req.session.user.id);
  if (!o) return res.status(404).json({ error: 'لا توجد مؤسسة مرتبطة بحسابك' });
  const { status } = req.body || {};
  if (!['open', 'closed', 'draft'].includes(status)) return res.status(400).json({ error: 'حالة غير صحيحة' });

  const r = await query(
    `UPDATE opportunities SET status = $1, updated_at = now()
      WHERE id = $2 AND org_id = $3 RETURNING id, title, status`,
    [status, req.params.id, o.id]
  );
  if (!r.rows[0]) return res.status(404).json({ error: 'الفرصة غير موجودة' });
  await audit({ actorId: req.session.user.id, action: `opportunity.${status}`, entityType: 'opportunity', entityId: r.rows[0].id, req });
  res.json(r.rows[0]);
});

/* قبول الحالة من قِبل المؤسسة */
router.patch('/org/cases/:id/accept', requireAuth, requireRole('org_admin'), async (req, res) => {
  const o = await myOrg(req.session.user.id);
  if (!o || o.status !== 'verified') return res.status(403).json({ error: 'المؤسسة غير معتمدة بعد' });

  const r = await query(
    `UPDATE cases SET org_id = $1, status = 'assigned', assigned_to = $2, assigned_at = now(), updated_at = now()
      WHERE id = $3 AND org_id IS NULL AND deleted_at IS NULL
      RETURNING id, code, title, status`,
    [o.id, req.session.user.id, req.params.id]
  );
  if (!r.rows[0]) return res.status(409).json({ error: 'الحالة لم تعد متاحة' });
  await audit({ actorId: req.session.user.id, action: 'case.accept', entityType: 'case', entityId: r.rows[0].id, req });
  res.json(r.rows[0]);
});

module.exports = router;
