/**
 * يُسَر — الواجهات العامة (بدون تسجيل دخول)
 * كل الأرقام والمحتوى تأتي من قاعدة البيانات مباشرة، لا شيء ثابت هنا.
 */
const router = require('express').Router();
const { query } = require('../db');

const ORG_TYPES = ['ngo', 'rehab_center', 'school', 'employer', 'gov'];

/* إحصاءات حقيقية للصفحة الرئيسية */
router.get('/stats', async (_req, res) => {
  const r = await query(`
    SELECT
      (SELECT count(*)::int FROM organizations WHERE status = 'verified')                 AS organizations,
      (SELECT count(*)::int FROM beneficiaries WHERE deleted_at IS NULL)                  AS beneficiaries,
      (SELECT count(*)::int FROM beneficiaries
        WHERE deleted_at IS NULL AND visibility IN ('organizations','public'))            AS profiles,
      (SELECT count(*)::int FROM opportunities
        WHERE status = 'open' AND (deadline IS NULL OR deadline >= current_date))        AS opportunities,
      (SELECT count(DISTINCT governorate_id)::int FROM organizations
        WHERE status = 'verified' AND governorate_id IS NOT NULL)                         AS governorates,
      (SELECT count(*)::int FROM org_services WHERE is_active)                            AS services,
      (SELECT count(*)::int FROM cases WHERE deleted_at IS NULL)                          AS cases,
      (SELECT count(*)::int FROM cases WHERE status = 'closed')                            AS cases_closed
  `);
  res.json(r.rows[0]);
});

/* دليل المؤسسات المعتمدة */
router.get('/organizations', async (req, res) => {
  const { q, gov, type, service } = req.query;
  const where = ["o.status = 'verified'"];
  const params = [];
  if (q) {
    params.push(`%${q}%`);
    where.push(`(o.name ILIKE $${params.length} OR o.about ILIKE $${params.length} OR o.city ILIKE $${params.length})`);
  }
  if (gov) { params.push(Number(gov)); where.push(`o.governorate_id = $${params.length}`); }
  if (type && ORG_TYPES.includes(type)) { params.push(type); where.push(`o.org_type = $${params.length}`); }
  if (service) {
    params.push(service);
    where.push(`EXISTS (SELECT 1 FROM org_services s JOIN service_categories c ON c.id = s.category_id
                        WHERE s.org_id = o.id AND s.is_active AND c.slug = $${params.length})`);
  }

  const r = await query(
    `SELECT o.id, o.name, o.slug, o.org_type, o.city, o.about, o.logo_url, o.website,
            g.name_ar AS governorate,
            (SELECT count(*)::int FROM org_services s WHERE s.org_id = o.id AND s.is_active) AS services_count,
            (SELECT count(*)::int FROM opportunities p WHERE p.org_id = o.id AND p.status = 'open') AS opportunities_count
       FROM organizations o
       LEFT JOIN governorates g ON g.id = o.governorate_id
      WHERE ${where.join(' AND ')}
      ORDER BY o.verified_at DESC NULLS LAST, o.name
      LIMIT 60`,
    params
  );
  res.json({ rows: r.rows });
});

/* صفحة مؤسسة واحدة عبر الرابط المختصر */
router.get('/organizations/:slug', async (req, res) => {
  const r = await query(
    `SELECT o.id, o.name, o.slug, o.org_type, o.city, o.address, o.phone, o.email, o.website,
            o.about, o.logo_url, o.verified_at, g.name_ar AS governorate
       FROM organizations o LEFT JOIN governorates g ON g.id = o.governorate_id
      WHERE o.slug = $1 AND o.status = 'verified'`,
    [req.params.slug]
  );
  if (!r.rows[0]) return res.status(404).json({ error: 'المؤسسة غير موجودة أو لم تُعتمد بعد' });

  const services = await query(
    `SELECT s.id, s.title, s.description, s.coverage, s.is_free, c.name_ar AS category, c.slug AS category_slug
       FROM org_services s JOIN service_categories c ON c.id = s.category_id
      WHERE s.org_id = $1 AND s.is_active ORDER BY s.created_at DESC`,
    [r.rows[0].id]
  );
  const opps = await query(
    `SELECT id, title, type, description, is_remote, work_schedule, salary_min, salary_max, currency, deadline
       FROM opportunities
      WHERE org_id = $1 AND status = 'open' AND (deadline IS NULL OR deadline >= current_date)
      ORDER BY created_at DESC`,
    [r.rows[0].id]
  );
  res.json({ ...r.rows[0], services: services.rows, opportunities: opps.rows });
});

/* الأخبار المنشورة */
router.get('/news', async (req, res) => {
  const limit = Math.min(50, Math.max(1, Number(req.query.limit || 20)));
  const r = await query(
    `SELECT id, slug, title, excerpt, body, cover_url, published_at
       FROM news WHERE status = 'published'
      ORDER BY published_at DESC NULLS LAST, created_at DESC
      LIMIT $1`,
    [limit]
  );
  res.json({ rows: r.rows });
});

/* الفرص المتاحة */
router.get('/opportunities', async (req, res) => {
  const { q, type, gov, remote } = req.query;
  const where = ["p.status = 'open'", '(p.deadline IS NULL OR p.deadline >= current_date)'];
  const params = [];
  if (q) {
    params.push(`%${q}%`);
    where.push(`(p.title ILIKE $${params.length} OR p.description ILIKE $${params.length} OR o.name ILIKE $${params.length})`);
  }
  if (type) { params.push(type); where.push(`p.type = $${params.length}`); }
  if (gov) { params.push(Number(gov)); where.push(`p.governorate_id = $${params.length}`); }
  if (remote === '1') where.push('p.is_remote');

  const r = await query(
    `SELECT p.id, p.title, p.type, p.description, p.requirements, p.is_remote, p.work_schedule,
            p.salary_min, p.salary_max, p.currency, p.seats, p.deadline, p.accessibility_notes,
            o.name AS org_name, o.slug AS org_slug, g.name_ar AS governorate
       FROM opportunities p
       JOIN organizations o ON o.id = p.org_id AND o.status = 'verified'
       LEFT JOIN governorates g ON g.id = p.governorate_id
      WHERE ${where.join(' AND ')}
      ORDER BY p.created_at DESC
      LIMIT 60`,
    params
  );
  res.json({ rows: r.rows });
});

/* فئات الخدمات مع عدد المؤسسات المقدمة لها */
router.get('/services', async (_req, res) => {
  const r = await query(
    `SELECT c.id, c.slug, c.name_ar, c.description_ar,
            count(DISTINCT s.org_id) FILTER (WHERE s.is_active)::int AS orgs_count
       FROM service_categories c
       LEFT JOIN org_services s ON s.category_id = c.id
      GROUP BY c.id ORDER BY c.id`
  );
  res.json({ rows: r.rows });
});

/* المحافظات */
router.get('/governorates', async (_req, res) => {
  const r = await query('SELECT id, code, name_ar FROM governorates ORDER BY id');
  res.json({ rows: r.rows });
});

/* دليل القدرات: فقط من اختار الظهور العام، وبدون الاسم الكامل */
router.get('/talents', async (_req, res) => {
  const r = await query(
    `SELECT left(b.full_name, position(' ' in b.full_name || ' ') - 1) AS first_name,
            b.public_headline, b.city, g.name_ar AS governorate,
            COALESCE((SELECT array_agg(s.name_ar)
                        FROM beneficiary_skills bs JOIN skills s ON s.id = bs.skill_id
                       WHERE bs.beneficiary_id = b.id), '{}'::text[]) AS skills
       FROM beneficiaries b LEFT JOIN governorates g ON g.id = b.governorate_id
      WHERE b.visibility = 'public' AND b.deleted_at IS NULL AND b.public_headline IS NOT NULL
      ORDER BY b.created_at DESC LIMIT 24`
  );
  res.json({ rows: r.rows });
});

module.exports = router;
