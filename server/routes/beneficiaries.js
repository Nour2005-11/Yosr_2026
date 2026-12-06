/**
 * يُسَر — إدارة المستفيدين
 * GET   /api/beneficiaries?q=&page=
 * POST  /api/beneficiaries
 * GET   /api/beneficiaries/:id
 */
const router = require('express').Router();
const { query, audit } = require('../db');
const { requireAuth } = require('../auth');

const VISIBILITY = ['private', 'organizations', 'public'];

router.get('/', requireAuth, async (req, res) => {
  const { q } = req.query;
  const page = Math.max(1, Number(req.query.page || 1));
  const per = Math.min(50, Math.max(5, Number(req.query.per || 20)));

  const where = ['b.deleted_at IS NULL'];
  const params = [];
  if (q) {
    params.push(`%${q}%`);
    where.push(`(b.full_name ILIKE $${params.length} OR b.phone ILIKE $${params.length} OR b.city ILIKE $${params.length})`);
  }
  const whereSql = where.join(' AND ');

  const total = await query(`SELECT count(*)::int AS n FROM beneficiaries b WHERE ${whereSql}`, params);
  params.push(per, (page - 1) * per);

  const rows = await query(
    `SELECT b.id, b.full_name, b.birth_date, b.gender, b.phone, b.city,
            b.visibility, b.public_headline, b.created_at,
            g.name_ar AS governorate,
            (SELECT count(*)::int FROM cases c WHERE c.beneficiary_id = b.id) AS cases_count,
            EXTRACT(YEAR FROM age(b.birth_date))::int AS age
       FROM beneficiaries b
       LEFT JOIN governorates g ON g.id = b.governorate_id
      WHERE ${whereSql}
      ORDER BY b.created_at DESC
      LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );

  res.json({ total: total.rows[0].n, page, per, rows: rows.rows });
});

router.post('/', requireAuth, async (req, res) => {
  const b = req.body || {};
  const errors = [];
  if (!b.full_name || String(b.full_name).trim().length < 3) errors.push('اسم المستفيد مطلوب');
  if (b.birth_date && !/^\d{4}-\d{2}-\d{2}$/.test(b.birth_date)) errors.push('تاريخ الميلاد غير صحيح');
  if (b.visibility && !VISIBILITY.includes(b.visibility)) errors.push('مستوى الظهور غير صحيح');
  if (errors.length) return res.status(400).json({ error: errors[0], errors });

  const r = await query(
    `INSERT INTO beneficiaries
       (full_name, birth_date, gender, phone, governorate_id, city, address_note,
        disability_type, functional_notes, visibility, public_headline, created_by)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
     RETURNING id, full_name, visibility, created_at`,
    [
      String(b.full_name).trim(),
      b.birth_date || null,
      b.gender || null,
      b.phone || null,
      b.governorate_id || null,
      b.city || null,
      b.address_note || null,
      b.disability_type || null,
      b.functional_notes || null,
      b.visibility || 'private',
      b.public_headline || null,
      req.session.user.id,
    ]
  );

  await audit({
    actorId: req.session.user.id,
    action: 'beneficiary.create',
    entityType: 'beneficiary',
    entityId: r.rows[0].id,
    after: { full_name: r.rows[0].full_name, visibility: r.rows[0].visibility },
    req,
  });
  res.status(201).json(r.rows[0]);
});

router.get('/:id', requireAuth, async (req, res) => {
  const r = await query(
    `SELECT b.*, g.name_ar AS governorate
       FROM beneficiaries b LEFT JOIN governorates g ON g.id = b.governorate_id
      WHERE b.id = $1 AND b.deleted_at IS NULL`,
    [req.params.id]
  );
  if (!r.rows[0]) return res.status(404).json({ error: 'المستفيد غير موجود' });

  const skills = await query(
    `SELECT s.name_ar, bs.level FROM beneficiary_skills bs
       JOIN skills s ON s.id = bs.skill_id WHERE bs.beneficiary_id = $1`,
    [req.params.id]
  );
  const needs = await query(
    `SELECT need_type, description, is_public FROM support_needs WHERE beneficiary_id = $1`,
    [req.params.id]
  );
  res.json({ ...r.rows[0], skills: skills.rows, needs: needs.rows });
});

module.exports = router;
