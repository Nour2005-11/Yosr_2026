/* ==========================================================
   يُسَر — common.js
   سلوك الشريط العلوي، أدوات مشتركة، وتعبئة القوائم المرجعية
   ========================================================== */
(function () {
  'use strict';

  /* حالة الدخول في الشريط */
  API.get('/api/me').then((me) => {
    document.body.dataset.user = me.id;
    const slot = document.querySelector('[data-auth-slot]');
    if (!slot) return;
    const label = me.roles.some((r) => ['admin', 'dpo', 'auditor'].includes(r))
      ? (I18N.lang === 'en' ? 'Dashboard' : 'لوحة الإدارة')
      : (I18N.lang === 'en' ? 'My account' : 'حسابي');
    slot.innerHTML = `
      <button class="icon-btn bell-btn" data-bell type="button" aria-label="${I18N.t('notif.title')}">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M18 9a6 6 0 1 0-12 0c0 5-2 6-2 6h16s-2-1-2-6"/><path d="M10.3 20a2 2 0 0 0 3.4 0"/></svg>
        <span class="bell-dot" hidden></span>
      </button>
      <a class="btn btn-ghost btn-sm" href="${escapeHtml(me.home || '/portal.html')}">${label}</a>
      <button class="btn btn-outline btn-sm" data-logout>${I18N.t('common.logout')}</button>`;
    initNotifications();
  }).catch(() => {
    const slot = document.querySelector('[data-auth-slot]');
    if (slot) {
      slot.innerHTML = `
        <a class="btn btn-outline btn-sm" href="/login.html" data-i18n="nav.login">${I18N.t('nav.login')}</a>
        <a class="btn btn-primary btn-sm" href="/register.html" data-i18n="nav.register">${I18N.t('nav.register')}</a>`;
    }
  });

  /* ---------------- جرس الإشعارات ---------------- */
  function initNotifications() {
    const btn = document.querySelector('[data-bell]');
    if (!btn) return;
    const dot = btn.querySelector('.bell-dot');

    const panel = document.createElement('div');
    panel.className = 'notif-panel';
    panel.hidden = true;
    panel.innerHTML = `
      <div class="notif-head">
        <b>${I18N.t('notif.title')}</b>
        <button type="button" class="notif-all" data-notif-all>${I18N.t('notif.markAll')}</button>
      </div>
      <div class="notif-list" data-notif-list></div>`;
    document.body.appendChild(panel);
    const list = panel.querySelector('[data-notif-list]');

    async function refreshCount() {
      try {
        const { unread } = await API.get('/api/notifications');
        dot.hidden = !unread;
        dot.textContent = unread > 9 ? '9+' : String(unread || '');
      } catch (_) { /* تجاهل */ }
    }

    async function refreshList() {
      list.innerHTML = `<div class="notif-empty">${I18N.t('common.loading')}</div>`;
      try {
        const { rows, unread } = await API.get('/api/notifications');
        dot.hidden = !unread;
        dot.textContent = unread > 9 ? '9+' : String(unread || '');
        if (!rows.length) {
          list.innerHTML = `<div class="notif-empty">${I18N.t('notif.empty')}</div>`;
          return;
        }
        list.innerHTML = rows.map((n) => `
          <a class="notif-item ${n.read_at ? '' : 'unread'}" href="${escapeHtml(n.link || '#')}" data-notif-id="${n.id}">
            <b>${escapeHtml(n.title)}</b>
            ${n.body ? `<span>${escapeHtml(n.body)}</span>` : ''}
            <time>${fmtDate(n.created_at)}</time>
          </a>`).join('');
      } catch (e) {
        list.innerHTML = `<div class="notif-empty">${escapeHtml(e.message)}</div>`;
      }
    }

    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      panel.hidden = !panel.hidden;
      btn.classList.toggle('open', !panel.hidden);
      if (!panel.hidden) refreshList();
    });

    panel.addEventListener('click', async (e) => {
      const item = e.target.closest('[data-notif-id]');
      if (item) {
        await API.patch('/api/notifications/' + item.dataset.notifId + '/read').catch(() => {});
      }
      const all = e.target.closest('[data-notif-all]');
      if (all) {
        await API.post('/api/notifications/read-all').catch(() => {});
        refreshList();
        refreshCount();
      }
      e.stopPropagation();
    });

    document.addEventListener('click', (e) => {
      if (!panel.hidden && !panel.contains(e.target) && !btn.contains(e.target)) {
        panel.hidden = true;
        btn.classList.remove('open');
      }
    });

    refreshCount();
    setInterval(refreshCount, 60000);
  }

  document.addEventListener('click', async (e) => {
    const out = e.target.closest('[data-logout]');
    if (!out) return;
    e.preventDefault();
    await API.post('/api/logout').catch(() => {});
    location.href = '/';
  });

  /* أدوات عامة */
  window.num = (n) => Number(n || 0).toLocaleString(I18N.lang === 'en' ? 'en-US' : 'en-GB');
  window.statusLabel = (s) => I18N.t('status.' + s, s);
  window.statusBadge = (s) => `<span class="badge badge-${['verified', 'active'].includes(s) ? 'verified' : s === 'pending' ? 'pending' : s === 'rejected' ? 'rejected' : 'neutral'}">${escapeHtml(statusLabel(s))}</span>`;
  window.orgTypeLabel = (t) => I18N.t('orgType.' + t, t);
  window.oppTypeLabel = (t) => I18N.t('oppType.' + t, t);

  window.fillGovernorates = async function (select, includeAll) {
    try {
      const { rows } = await API.get('/api/public/governorates');
      const first = includeAll
        ? `<option value="">${I18N.t('dir.allGovs')}</option>`
        : `<option value="">${I18N.t('common.choose')}</option>`;
      select.innerHTML = first + rows.map((g) => `<option value="${g.id}">${escapeHtml(g.name_ar)}</option>`).join('');
    } catch (_) { /* تجاهل */ }
  };

  /* إعادة رسم النصوص عند تبديل اللغة */
  document.addEventListener('langchange', () => {
    document.querySelectorAll('[data-auth-slot] .btn').forEach((b) => {
      if (b.dataset.logout !== undefined) b.textContent = I18N.t('common.logout');
    });
  });
})();
