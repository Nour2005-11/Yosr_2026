/* ==========================================================
   يُسَر — audit.js
   ========================================================== */
(async function () {
  'use strict';
  const table = document.querySelector('#auditTable tbody');

  try {
    const { rows } = await API.get('/api/audit?limit=100');
    if (!rows.length) {
      table.innerHTML = '<tr><td colspan="5" class="empty">لا توجد إجراءات مسجّلة بعد</td></tr>';
      return;
    }
    table.innerHTML = rows.map((a) => `
      <tr>
        <td>${fmtDate(a.created_at, true)}</td>
        <td>${escapeHtml(a.actor || '—')}</td>
        <td><span class="badge badge-neutral">${escapeHtml(a.action)}</span></td>
        <td>${escapeHtml(a.entity_type || '—')}${a.entity_id ? `<div class="muted-sm">#${String(a.entity_id).slice(0, 8)}</div>` : ''}</td>
        <td>${escapeHtml(a.reason || '—')}</td>
      </tr>`).join('');
  } catch (e) {
    table.innerHTML = `<tr><td colspan="5" class="empty">${escapeHtml(e.message)}</td></tr>`;
  }
})();
