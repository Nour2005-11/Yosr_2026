/**
 * يُسَر — التسجيل الذاتي
 * المؤسسة تسجّل نفسها (حالة pending حتى الاعتماد)، والمستفيد يسجّل حسابه بنفسه،
 * والمتطوع كذلك. كل كلمة مرور تُشفَّر داخل PostgreSQL عبر pgcrypto.
 */
const router = require('express').Router();
const { pool } = require('../db');

const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v || '');

async function withTx(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const out = await fn(client);
    await client.query('COMMIT');
    return out;
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}

async function roleId(client, code) {
  const r = await client.query('SELECT id FROM roles WHERE code = $1', [code]);
  return r.rows[0]?.id;
}

/* ---------------- المستفيد ---------------- */
router.post('/beneficiary', async (req, res) => {
  const b = req.body || {};
  const errors = [];
  if (!b.full_name || String(b.full_name).trim().length < 3) errors.push('الاسم الكامل مطلوب');
  if (!emailOk(b.email)) errors.push('البريد الإلكتروني غير صحيح');
  if (!b.password || b.password.length < 8) errors.push('كلمة المرور يجب أن تكون 8 أحرف على الأقل');
  if (!b.consent) errors.push('يجب الموافقة على سياسة الخصوصية');
  if (errors.length) return res.status(400).json({ error: errors[0], errors });

  try {
    const out = await withTx(async (c) => {
      const u = await c.query(
        `INSERT INTO users (full_name, email, phone, password_hash, status, locale)
         VALUES ($1, $2, $3, crypt($4, gen_salt('bf', 10)), 'active', $5)
         RETURNING id`,
        [b.full_name.trim(), b.email.trim(), b.phone || null, b.password, b.locale === 'en' ? 'en' : 'ar']
      );
      const uid = u.rows[0].id;
      await c.query('INSERT INTO user_roles (user_id, role_id) VALUES ($1, $2)', [uid, await roleId(c, 'beneficiary')]);

      const ben = await c.query(
        `INSERT INTO beneficiaries
           (user_id, created_by, full_name, birth_date, gender, phone, governorate_id, city,
            functional_notes, visibility, public_headline)
         VALUES ($1,$1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
         RETURNING id`,
        [
          uid, b.full_name.trim(), b.birth_date || null, b.gender || null, b.phone || null,
          b.governorate_id || null, b.city || null, b.notes || null,
          ['private', 'organizations', 'public'].includes(b.visibility) ? b.visibility : 'private',
          b.public_headline || null,
        ]
      );

      await c.query(
        `INSERT INTO consent_records (user_id, subject_id, purpose, policy_version, granted, granted_at, ip_address)
         VALUES ($1, $2, 'account', 'v1.0', true, now(), $3)`,
        [uid, ben.rows[0].id, req.ip || null]
      );
      await c.query(
        `INSERT INTO audit_logs (actor_id, action, entity_type, entity_id)
         VALUES ($1, 'beneficiary.self_register', 'beneficiary', $2)`,
        [uid, ben.rows[0].id]
      );
      return { id: uid, beneficiary_id: ben.rows[0].id };
    });
    res.status(201).json({ ok: true, ...out, message: 'تم إنشاء الحساب، يمكنك الدخول الآن' });
  } catch (e) {
    if (e.code === '23505') return res.status(409).json({ error: 'هذا البريد أو الهاتف مسجّل مسبقاً، جرّبي تسجيل الدخول' });
    throw e;
  }
});

/* ---------------- المؤسسة ---------------- */
router.post('/organization', async (req, res) => {
  const b = req.body || {};
  const errors = [];
  if (!b.org_name || String(b.org_name).trim().length < 3) errors.push('اسم المؤسسة مطلوب');
  if (!/^[a-z0-9-]{3,60}$/.test(b.slug || '')) errors.push('الرابط المختصر: حروف إنجليزية صغيرة وأرقام وشرطات');
  if (!b.contact_name || String(b.contact_name).trim().length < 3) errors.push('اسم المسؤول مطلوب');
  if (!emailOk(b.email)) errors.push('البريد الإلكتروني غير صحيح');
  if (!b.password || b.password.length < 8) errors.push('كلمة المرور يجب أن تكون 8 أحرف على الأقل');
  if (!b.consent) errors.push('يجب الموافقة على شروط الانضمام');
  if (errors.length) return res.status(400).json({ error: errors[0], errors });

  try {
    const out = await withTx(async (c) => {
      const u = await c.query(
        `INSERT INTO users (full_name, email, phone, password_hash, status)
         VALUES ($1, $2, $3, crypt($4, gen_salt('bf', 10)), 'pending') RETURNING id`,
        [b.contact_name.trim(), b.email.trim(), b.phone || null, b.password]
      );
      const uid = u.rows[0].id;
      await c.query('INSERT INTO user_roles (user_id, role_id) VALUES ($1, $2)', [uid, await roleId(c, 'org_admin')]);

      const o = await c.query(
        `INSERT INTO organizations
           (name, slug, org_type, license_no, governorate_id, city, address, phone, email, website, about, status)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'pending') RETURNING id`,
        [
          b.org_name.trim(), b.slug.trim(), b.org_type || 'ngo', b.license_no || null,
          b.governorate_id || null, b.city || null, b.address || null,
          b.phone || null, b.email.trim(), b.website || null, b.about || null,
        ]
      );
      await c.query(
        `INSERT INTO org_members (org_id, user_id, role_in_org) VALUES ($1, $2, 'owner')`,
        [o.rows[0].id, uid]
      );
      await c.query(
        `INSERT INTO audit_logs (actor_id, action, entity_type, entity_id)
         VALUES ($1, 'organization.self_register', 'organization', $2)`,
        [uid, o.rows[0].id]
      );
      return { id: uid, organization_id: o.rows[0].id };
    });
    res.status(201).json({
      ok: true, ...out,
      message: 'تم استلام طلب الانضمام. سيتم التحقق من بيانات المؤسسة واعتمادها من فريق المنصة.',
    });
  } catch (e) {
    if (e.code === '23505') {
      const field = /slug/.test(e.detail || '') ? 'الرابط المختصر مستخدم، اختاري غيره' : 'البريد مسجّل مسبقاً';
      return res.status(409).json({ error: field });
    }
    throw e;
  }
});

/* ---------------- المتطوع ---------------- */
router.post('/volunteer', async (req, res) => {
  const b = req.body || {};
  const errors = [];
  if (!b.full_name || String(b.full_name).trim().length < 3) errors.push('الاسم مطلوب');
  if (!emailOk(b.email)) errors.push('البريد الإلكتروني غير صحيح');
  if (!b.password || b.password.length < 8) errors.push('كلمة المرور يجب أن تكون 8 أحرف على الأقل');
  if (!b.consent) errors.push('يجب الموافقة على سياسة الخصوصية');
  if (errors.length) return res.status(400).json({ error: errors[0], errors });

  try {
    const out = await withTx(async (c) => {
      const u = await c.query(
        `INSERT INTO users (full_name, email, phone, password_hash, status, a11y_prefs)
         VALUES ($1, $2, $3, crypt($4, gen_salt('bf', 10)), 'active', $5::jsonb) RETURNING id`,
        [b.full_name.trim(), b.email.trim(), b.phone || null, b.password, JSON.stringify({ volunteer_skills: b.skills || '', city: b.city || '' })]
      );
      await c.query('INSERT INTO user_roles (user_id, role_id) VALUES ($1, $2)', [u.rows[0].id, await roleId(c, 'volunteer')]);
      await c.query(
        `INSERT INTO audit_logs (actor_id, action, entity_type, entity_id)
         VALUES ($1, 'volunteer.self_register', 'user', $1)`,
        [u.rows[0].id]
      );
      return { id: u.rows[0].id };
    });
    res.status(201).json({ ok: true, ...out, message: 'تم تسجيلك كمتطوع، شكراً لك' });
  } catch (e) {
    if (e.code === '23505') return res.status(409).json({ error: 'هذا البريد أو الهاتف مسجّل مسبقاً' });
    throw e;
  }
});

module.exports = router;
