/* ==========================================================
   يُسَر — users.js
   ========================================================== */
(function () {
  'use strict';

  const table = document.querySelector('#usersTable tbody');
  const search = document.getElementById('search');
  let timer = null;

  const badge = (s) => `<span class="badge badge-${
    { active: 'verified', pending: 'pending', suspended: 'rejected', disabled: 'neutral' }[s] || 'neutral'
  }">${{ active: 'مفعّل', pending: 'بانتظار التفعيل', suspended: 'موقوف', disabled: 'معطّل' }[s] || s}</span>`;

  async function load() {
    table.innerHTML = '<tr><td colspan="6" class="empty">جارٍ التحميل…</td></tr>';
    const qs = new URLSearchParams();
    if (search.value.trim()) qs.set('q', search.value.trim());
    try {
      const { rows } = await API.get('/api/users?' + qs);
      if (!rows.length) {
        table.innerHTML = '<tr><td colspan="6" class="empty">لا يوجد مستخدمون مطابقون</td></tr>';
        return;
      }
      table.innerHTML = rows.map((u) => `
        <tr data-id="${u.id}">
          <td><b>${escapeHtml(u.full_name)}</b><div class="muted-sm" dir="ltr">${escapeHtml(u.email || u.phone || '')}</div></td>
          <td>${(u.roles || []).map((r) => `<span class="badge badge-neutral">${roleLabel(r)}</span>`).join(' ') || '—'}</td>
          <td>${badge(u.status)}</td>
          <td>${u.last_login_at ? fmtDate(u.last_login_at, true) : 'لم يدخل بعد'}</td>
          <td>${fmtDate(u.created_at)}</td>
          <td class="row-actions">
            ${u.status === 'active'
              ? '<button class="btn btn-outline btn-xs" data-act="suspended">إيقاف</button>'
              : '<button class="btn btn-success btn-xs" data-act="active">تفعيل</button>'}
          </td>
        </tr>`).join('');
    } catch (e) {
      table.innerHTML = `<tr><td colspan="6" class="empty">${escapeHtml(e.message)}</td></tr>`;
    }
  }

  search.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(load, 300);
  });

  table.addEventListener('click', async (e) => {
    const btn = e.target.closest('button[data-act]');
    if (!btn) return;
    const id = btn.closest('tr').dataset.id;
    btn.disabled = true;
    try {
      await API.patch(`/api/users/${id}/status`, { status: btn.dataset.act });
      toast('تم تحديث حالة الحساب');
      load();
    } catch (err) {
      toast(err.message, 'error');
      btn.disabled = false;
    }
  });

  load();
})();
