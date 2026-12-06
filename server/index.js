/**
 * يُسَر — خادم لوحة الإدارة
 * Express + PostgreSQL
 */
require('dotenv').config();
const path = require('path');
const express = require('express');
const session = require('express-session');

const { query } = require('./db');
const { login, requireAuth, requireRole, homeFor } = require('./auth');

const app = express();
const PORT = Number(process.env.PORT || 3000);

app.use(express.json({ limit: '1mb' }));
app.use(
  session({
    name: 'yosr.sid',
    secret: process.env.SESSION_SECRET || 'yosr-dev-secret-change-me',
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: false, // في الإنتاج مع HTTPS اجعليها true
      maxAge: 1000 * 60 * 60 * 8,
    },
  })
);
app.use(express.static(path.join(__dirname, '..', 'public')));

/* ------------------------------------------------------------------ */
/*  الصحة والمصادقة                                                    */
/* ------------------------------------------------------------------ */
app.get('/api/health', async (_req, res) => {
  try {
    const r = await query('SELECT count(*)::int AS t FROM information_schema.tables WHERE table_schema=$1', ['public']);
    res.json({ ok: true, tables: r.rows[0].t });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

app.post('/api/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: 'أدخلي البريد وكلمة المرور' });

  let result;
  try {
    result = await login(String(email).trim(), String(password));
  } catch (e) {
    console.error('[login]', e.message);
    return res.status(503).json({ error: 'تعذّر الاتصال بقاعدة البيانات، تأكدي أن PostgreSQL يعمل' });
  }
  if (!result.ok) {
    const messages = {
      not_found: 'لا يوجد حساب بهذا البريد',
      no_password: 'هذا الحساب لا يملك كلمة مرور',
      inactive: 'الحساب قيد المراجعة أو غير مفعّل. إن كنتِ مؤسسة فانتظري اعتماد طلب الانضمام',
      bad_password: 'كلمة المرور غير صحيحة',
      no_role: 'هذا الحساب لا يملك أي دور بعد، تواصلي مع الإدارة',
    };
    return res.status(401).json({ error: messages[result.code] || 'تعذّر تسجيل الدخول' });
  }

  req.session.user = {
    id: result.user.id,
    name: result.user.full_name,
    email: result.user.email,
    roles: result.roles,
    avatar: result.user.avatar_url || null,
    home: homeFor(result.roles),
  };
  res.json({ ok: true, user: req.session.user, redirect: req.session.user.home });
});

app.post('/api/logout', (req, res) => {
  req.session.destroy(() => res.json({ ok: true }));
});

app.get('/api/me', async (req, res) => {
  if (!req.session?.user) return res.status(401).json({ error: 'غير مسجّل' });
  const r = await query('SELECT avatar_url FROM users WHERE id = $1', [req.session.user.id]);
  req.session.user.avatar = r.rows[0]?.avatar_url || null;
  res.json(req.session.user);
});

/* صورة الحساب */
app.patch('/api/me/avatar', requireAuth, async (req, res) => {
  const url = req.body?.avatar_url;
  if (!url || !String(url).startsWith('/uploads/avatars/')) {
    return res.status(400).json({ error: 'رابط الصورة غير صالح' });
  }
  await query('UPDATE users SET avatar_url = $1 WHERE id = $2', [url, req.session.user.id]);
  req.session.user.avatar = url;
  res.json({ ok: true, avatar_url: url });
});

/* تحديث تفضيلات المستخدم (اللغة، الوضع الليلي، حجم الخط) */
app.patch('/api/me/prefs', requireAuth, async (req, res) => {
  const { locale, a11y_prefs } = req.body || {};
  const sets = [];
  const params = [];
  if (locale === 'ar' || locale === 'en') { params.push(locale); sets.push(`locale = $${params.length}`); }
  if (a11y_prefs && typeof a11y_prefs === 'object') {
    params.push(JSON.stringify(a11y_prefs));
    sets.push(`a11y_prefs = $${params.length}::jsonb`);
  }
  if (!sets.length) return res.status(400).json({ error: 'لا يوجد ما يُحدَّث' });
  params.push(req.session.user.id);
  await query(`UPDATE users SET ${sets.join(', ')} WHERE id = $${params.length}`, params);
  res.json({ ok: true });
});

/* ------------------------------------------------------------------ */
/*  الإحصاءات                                                          */
/* ------------------------------------------------------------------ */
app.get('/api/stats', requireAuth, async (_req, res) => {
  const q = `
    SELECT
      (SELECT count(*)::int FROM organizations)                       AS organizations_total,
      (SELECT count(*)::int FROM organizations WHERE status='pending') AS organizations_pending,
      (SELECT count(*)::int FROM organizations WHERE status='verified')AS organizations_verified,
      (SELECT count(*)::int FROM beneficiaries)                       AS beneficiaries_total,
      (SELECT count(*)::int FROM cases)                               AS cases_total,
      (SELECT count(*)::int FROM cases WHERE status IN ('new','under_review','assigned','in_progress')) AS cases_open,
      (SELECT count(*)::int FROM opportunities WHERE status='open')    AS opportunities_open,
      (SELECT count(*)::int FROM users WHERE status='active')          AS users_active`;
  const r = await query(q);
  res.json(r.rows[0]);
});

/* ------------------------------------------------------------------ */
/*  الراوترات                                                          */
/* ------------------------------------------------------------------ */
/* بيانات مرجعية تعبّئ نماذج الواجهة */
app.get('/api/meta', requireAuth, async (_req, res) => {
  const gov = await query('SELECT id, code, name_ar FROM governorates ORDER BY name_ar');
  res.json({ governorates: gov.rows });
});

app.use('/api/public', require('./routes/public'));
app.use('/api/register', require('./routes/register'));
app.use('/api/portal', require('./routes/portal'));
app.use('/api/organizations', require('./routes/organizations'));
app.use('/api/beneficiaries', require('./routes/beneficiaries'));
app.use('/api/users', require('./routes/users'));
app.use('/api/audit', require('./routes/audit'));
app.use('/api/news', require('./routes/news'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/upload', require('./routes/upload'));
app.use('/api/community', require('./routes/community').router);

/* صفحات الواجهة */


/* معالج أخطاء موحّد */
app.use((err, _req, res, _next) => {
  console.error('[server]', err);
  res.status(500).json({ error: 'حدث خطأ غير متوقع في الخادم' });
});

process.on('unhandledRejection', (e) => console.error('[unhandled]', e && e.message));

app.listen(PORT, () => {
  console.log(`\n  منصة يُسَر — لوحة الإدارة\n  http://localhost:${PORT}\n`);
});
