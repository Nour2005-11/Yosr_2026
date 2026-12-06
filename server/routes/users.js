/**
 * يُسَر — إدارة المستخدمين
 * GET   /api/users?q=&role=
 * PATCH /api/users/:id/status  { status }
 * POST  /api/users/:id/roles   { role }
 */
const router = require('express').Router();
const { query, audit } = require('../db');
const { requireAuth, requireRole } = require('../auth');

const STATUSES = ['pending', 'active', 'suspended'];
const ROLES = ['beneficiary', 'family', 'specialist', 'org_admin', 'volunteer', 'admin', 'dpo', 'auditor'];

router.get('/', requireAuth, async (req, res) => {
  const { q, role } = req.query;
  const where = ['u.deleted_at IS NULL'];
  const params = [];
  if (q) {
    params.push(`%${q}%`);
    where.push(`(u.full_name ILIKE $${params.length} OR u.email ILIKE $${params.length} OR u.phone ILIKE $${params.length})`);
  }
  if (role && ROLES.includes(role)) {
    params.push(role);
    where.push(`EXISTS (SELECT 1 FROM user_roles ur2 JOIN roles r2 ON r2.id = ur2.role_id WHERE ur2.user_id = u.id AND r2.code = $${params.length})`);
  }

  const rows = await query(
    `SELECT u.id, u.full_name, u.email, u.phone, u.status, u.last_login_at, u.created_at,
            COALESCE(array_agg(r.code::text) FILTER (WHERE r.code IS NOT NULL), '{}'::text[]) AS roles
       FROM users u
       LEFT JOIN user_roles ur ON ur.user_id = u.id
       LEFT JOIN roles r ON r.id = ur.role_id
      WHERE ${where.join(' AND ')}
      GROUP BY u.id
      ORDER BY u.created_at DESC
      LIMIT 100`,
    params
  );
  res.json({ rows: rows.rows });
});

router.patch('/:id/status', requireAuth, requireRole('admin'), async (req, res) => {
  const { status } = req.body || {};
  if (!STATUSES.includes(status)) return res.status(400).json({ error: 'حالة غير صحيحة' });
  if (req.params.id === req.session.user.id) return res.status(400).json({ error: 'لا يمكنك تعليق حسابك الشخصي' });

  const before = await query('SELECT id, full_name, status FROM users WHERE id = $1', [req.params.id]);
  if (!before.rows[0]) return res.status(404).json({ error: 'المستخدم غير موجود' });

  const r = await query(
    'UPDATE users SET status = $1 WHERE id = $2 RETURNING id, full_name, status',
    [status, req.params.id]
  );
  await audit({
    actorId: req.session.user.id,
    action: `user.${status}`,
    entityType: 'user',
    entityId: req.params.id,
    before: before.rows[0],
    after: r.rows[0],
    req,
  });
  res.json(r.rows[0]);
});

router.post('/:id/roles', requireAuth, requireRole('admin'), async (req, res) => {
  const { role } = req.body || {};
  if (!ROLES.includes(role)) return res.status(400).json({ error: 'دور غير صحيح' });

  const r = await query(
    `INSERT INTO user_roles (user_id, role_id, granted_by)
     SELECT $1, id, $2 FROM roles WHERE code = $3
     ON CONFLICT DO NOTHING
     RETURNING user_id`,
    [req.params.id, req.session.user.id, role]
  );
  await audit({
    actorId: req.session.user.id,
    action: 'user.role_grant',
    entityType: 'user',
    entityId: req.params.id,
    after: { role },
    req,
  });
  res.json({ ok: true, granted: r.rowCount > 0 });
});

module.exports = router;
