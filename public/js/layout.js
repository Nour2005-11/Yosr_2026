/* ==========================================================
   يُسَر — layout.js
   حماية الصفحات، بيانات المستخدم، القائمة الجانبية
   ========================================================== */
(async function () {
  'use strict';

  /* حماية: لا صفحة بدون جلسة */
  let me;
  try {
    me = await API.get('/api/me');
  } catch (_) {
    location.replace('/login.html');
    return;
  }

  /* لوحة الإدارة لفريق المنصة فقط */
  if (!(me.roles || []).some((r) => ['admin', 'dpo', 'auditor'].includes(r))) {
    location.replace(me.home || '/');
    return;
  }

  const nameEl = document.getElementById('userName');
  const roleEl = document.getElementById('userRole');
  const avEl = document.getElementById('userAvatar');
  if (nameEl) nameEl.textContent = me.name;
  if (roleEl) roleEl.textContent = (me.roles || []).map(roleLabel).join(' · ');
  if (avEl) avEl.textContent = (me.name || '؟').trim().charAt(0);

  function roleLabel(code) {
    return {
      admin: 'مدير النظام', dpo: 'حماية البيانات', auditor: 'مدقق',
      org_admin: 'مدير مؤسسة', specialist: 'أخصائي', beneficiary: 'مستفيد',
      family: 'عائلة', volunteer: 'متطوع',
    }[code] || code;
  }
  window.roleLabel = roleLabel;

  /* الخروج */
  const out = document.getElementById('logoutBtn');
  if (out) {
    out.addEventListener('click', async (e) => {
      e.preventDefault();
      await API.post('/api/logout').catch(() => {});
      location.replace('/login.html');
    });
  }

  /* عدّاد المؤسسات المعلّقة */
  try {
    const stats = await API.get('/api/stats');
    const badge = document.getElementById('navPending');
    if (badge && stats.organizations_pending > 0) {
      badge.textContent = stats.organizations_pending;
      badge.hidden = false;
    }
  } catch (_) { /* تجاهل */ }

  /* قائمة الجوال */
  const toggle = document.getElementById('navToggle');
  if (toggle) {
    toggle.style.display = '';
    toggle.addEventListener('click', () => document.body.classList.toggle('nav-open'));
    document.querySelector('.content')?.addEventListener('click', () => document.body.classList.remove('nav-open'));
  }
})();
