/**
 * يُسَر — طبقة الاتصال بقاعدة البيانات
 * تقرأ الإعدادات من ملف .env
 */
const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 5432),
  database: process.env.DB_NAME || 'yosr',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || '',
  max: 10,
  idleTimeoutMillis: 30000,
});

pool.on('error', (err) => {
  console.error('[db] خطأ غير متوقع في الاتصال:', err.message);
});

/** تنفيذ استعلام مع معاملات آمنة */
async function query(text, params) {
  const start = Date.now();
  try {
    const res = await pool.query(text, params);
    const ms = Date.now() - start;
    if (ms > 500) console.warn(`[db] استعلام بطيء (${ms}ms):`, text.slice(0, 80));
    return res;
  } catch (err) {
    console.error('[db] فشل الاستعلام:', err.message, '\n', text.slice(0, 120));
    throw err;
  }
}

/** كتابة سطر في سجل التدقيق */
async function audit({ actorId, action, entityType, entityId, reason, before, after, req }) {
  try {
    await query(
      `INSERT INTO audit_logs
         (actor_id, action, entity_type, entity_id, before_data, after_data, reason, ip_address, user_agent)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [
        actorId || null,
        action,
        entityType,
        entityId || null,
        before ? JSON.stringify(before) : null,
        after ? JSON.stringify(after) : null,
        reason || null,
        req?.ip || null,
        req?.headers?.['user-agent']?.slice(0, 250) || null,
      ]
    );
  } catch (e) {
    console.error('[audit] تعذّر تسجيل الإجراء:', e.message);
  }
}

module.exports = { pool, query, audit };
