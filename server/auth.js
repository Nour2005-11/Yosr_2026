/**
 * يُسَر — المصادقة والصلاحيات
 */
const { query } = require('./db');

/** قراءة أدوار المستخدم من القاعدة */
async function getRoles(userId) {
  const r = await query(
    `SELECT r.code FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE ur.user_id = $1`,
    [userId]
  );
  return r.rows.map((x) => x.code);
}

/** تسجيل الدخول: يتحقق من كلمة السر داخل قاعدة البيانات عبر pgcrypto */
async function login(email, password) {
  const r = await query(
    `SELECT id, full_name, email, phone, status, avatar_url, password_hash
       FROM users
      WHERE email = $1 AND deleted_at IS NULL
      LIMIT 1`,
    [email]
  );
  const user = r.rows[0];
  if (!user) return { ok: false, code: 'not_found' };
  if (!user.password_hash) return { ok: false, code: 'no_password' };
  if (user.status !== 'active') return { ok: false, code: 'inactive' };

  const check = await query('SELECT crypt($1, $2) = $2 AS ok', [password, user.password_hash]);
  if (!check.rows[0].ok) return { ok: false, code: 'bad_password' };

  const roles = await getRoles(user.id);
  if (!roles.length) return { ok: false, code: 'no_role' };

  await query('UPDATE users SET last_login_at = now() WHERE id = $1', [user.id]);
  delete user.password_hash;
  return { ok: true, user, roles };
}

function requireAuth(req, res, next) {
  if (req.session?.user) return next();
  res.status(401).json({ error: 'غير مصرّح — سجّلي الدخول أولاً' });
}

function requireRole(...allowed) {
  return (req, res, next) => {
    const roles = req.session?.user?.roles || [];
    if (roles.some((r) => allowed.includes(r))) return next();
    res.status(403).json({ error: 'لا تملك صلاحية لهذا الإجراء' });
  };
}

/** اتجاه الواجهة المناسب حسب الدور */
function homeFor(roles) {
  if (roles.some((r) => ['admin', 'dpo', 'auditor'].includes(r))) return '/dashboard.html';
  if (roles.includes('org_admin')) return '/portal-org.html';
  if (roles.some((r) => ['beneficiary', 'family'].includes(r))) return '/portal.html';
  return '/';
}

module.exports = { login, getRoles, homeFor, requireAuth, requireRole };
