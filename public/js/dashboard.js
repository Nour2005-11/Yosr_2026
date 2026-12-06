/* ==========================================================
   يُسَر — dashboard.js
   ========================================================== */
(async function () {
  'use strict';

  const statusBadge = (s) => `<span class="badge badge-${s}">${
    { pending: 'بانتظار المراجعة', verified: 'معتمدة', rejected: 'مرفوضة', suspended: 'موقوفة' }[s] || s
  }</span>`;

  const orgType = (t) => ({
    ngo: 'جمعية أهلية', rehab_center: 'مركز تأهيل', school: 'مركز تعليمي',
    employer: 'صاحب عمل', gov: 'جهة حكومية',
  }[t] || '—');

  try {
    const s = await API.get('/api/stats');
    document.getElementById('sOrg').textContent = s.organizations_total;
    document.getElementById('sOrgDelta').textContent = `${s.organizations_verified} معتمدة · ${s.organizations_pending} معلّقة`;
    document.getElementById('sBen').textContent = s.beneficiaries_total;
    document.getElementById('sCases').textContent = s.cases_open;
    document.getElementById('sCasesDelta').textContent = `${s.cases_total} حالة إجمالاً`;
    document.getElementById('sUsers').textContent = s.users_active;
  } catch (e) {
    toast(e.message, 'error');
  }

  try {
    const { rows } = await API.get('/api/organizations?status=pending&per=6');
    const tbody = document.querySelector('#pendingTable tbody');
    tbody.innerHTML = rows.length
      ? rows.map((o) => `
        <tr>
          <td><b>${escapeHtml(o.name)}</b><div class="muted-sm">${escapeHtml(o.email || o.phone || '')}</div></td>
          <td>${orgType(o.org_type)}</td>
          <td>${escapeHtml(o.governorate || '—')}</td>
          <td>${fmtDate(o.created_at)}</td>
          <td>${statusBadge(o.status)}</td>
          <td><a class="btn btn-outline btn-xs" href="/organizations.html?status=pending">مراجعة</a></td>
        </tr>`).join('')
      : '<tr><td colspan="6" class="empty">لا توجد مؤسسات بانتظار المراجعة</td></tr>';
  } catch (e) {
    toast(e.message, 'error');
  }

  try {
    const { rows } = await API.get('/api/audit?limit=8');
    const tbody = document.querySelector('#auditTable tbody');
    tbody.innerHTML = rows.length
      ? rows.map((a) => `
        <tr>
          <td><span class="badge badge-neutral">${escapeHtml(a.action)}</span></td>
          <td>${escapeHtml(a.actor || '—')}</td>
          <td>${escapeHtml(a.entity_type || '—')}</td>
          <td>${fmtDate(a.created_at, true)}</td>
        </tr>`).join('')
      : '<tr><td colspan="4" class="empty">السجل فارغ</td></tr>';
  } catch (e) {
    toast(e.message, 'error');
  }
})();
