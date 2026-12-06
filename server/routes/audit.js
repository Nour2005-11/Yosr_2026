/**
 * يُسَر — سجل التدقيق
 * GET /api/audit?limit=30
 */
const router = require('express').Router();
const { query } = require('../db');
const { requireAuth, requireRole } = require('../auth');

router.get('/', requireAuth, requireRole('admin', 'auditor', 'dpo'), async (req, res) => {
  const limit = Math.min(200, Math.max(5, Number(req.query.limit || 30)));
  const rows = await query(
    `SELECT a.id, a.action, a.entity_type, a.entity_id, a.reason, a.created_at,
            u.full_name AS actor
       FROM audit_logs a LEFT JOIN users u ON u.id = a.actor_id
      ORDER BY a.created_at DESC
      LIMIT $1`,
    [limit]
  );
  res.json({ rows: rows.rows });
});

module.exports = router;
