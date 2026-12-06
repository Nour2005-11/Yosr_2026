/* ==========================================================
   يُسَر — home.js
   كل ما يظهر في الصفحة يأتي من قاعدة البيانات عبر /api/public
   ========================================================== */
(function () {
  'use strict';

  const ICONS = {
    rehab: '<path d="M12 21s-7-4.6-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.4-7 10-7 10Z"/>',
    devices: '<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 21h8M12 17v4"/>',
    education: '<path d="M3 8l9-4 9 4-9 4-9-4Z"/><path d="M7 10v5c0 1.5 2.2 3 5 3s5-1.5 5-3v-5"/>',
    employment: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"/>',
    psychosocial: '<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0M9 9.5h.01M15 9.5h.01"/>',
    legal: '<path d="M12 3v18M5 7h14M7 7l-3 6h6L7 7Zm10 0-3 6h6l-3-6Z"/>',
  };

  const esc = escapeHtml;

  function loadHeroCard() {
    const art = document.getElementById('heroArt');
    if (!art) return;
    const variant = new URLSearchParams(location.search).get('hero');
    art.dataset.variant = variant === 'verse' ? 'verse' : 'photo';
  }

  async function loadStats() {
    try {
      const s = await API.get('/api/public/stats');
      document.getElementById('stOrgs').textContent = num(s.organizations);
      document.getElementById('stBenef').textContent = num(s.beneficiaries);
      document.getElementById('stOpps').textContent = num(s.opportunities);
      document.getElementById('stGovs').textContent = num(s.governorates);
      document.getElementById('chipOrgs').textContent = num(s.organizations);
      document.getElementById('chipOpps').textContent = num(s.opportunities);
    } catch (_) { /* الأرقام تبقى شرطات */ }
  }

  async function loadServices() {
    const box = document.getElementById('services');
    try {
      const { rows } = await API.get('/api/public/services');
      if (!rows.length) {
        box.innerHTML = `<div class="empty-state">${I18N.t('home.servicesEmpty')}</div>`;
        return;
      }
      box.innerHTML = rows.map((c) => `
        <a class="card hover" href="/organizations.html?service=${encodeURIComponent(c.slug)}">
          <div class="icon-badge"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7">${ICONS[c.slug] || ICONS.rehab}</svg></div>
          <h3>${esc(c.name_ar)}</h3>
          <p>${esc(c.description_ar || '')}</p>
          <div class="meta"><span class="tag">${num(c.orgs_count)} ${I18N.t('dir.orgsCount')}</span></div>
        </a>`).join('');
    } catch (e) {
      box.innerHTML = `<div class="empty-state">${esc(e.message)}</div>`;
    }
  }

  async function loadOrgs() {
    const box = document.getElementById('orgs');
    try {
      const { rows } = await API.get('/api/public/organizations');
      if (!rows.length) {
        box.innerHTML = `<div class="empty-state"><b>${I18N.t('home.orgsTitle')}</b>${I18N.t('home.orgsEmpty')}</div>`;
        return;
      }
      box.innerHTML = rows.slice(0, 3).map((o) => `
        <a class="card hover" href="/organization.html?slug=${encodeURIComponent(o.slug)}">
          <div class="meta" style="margin:0 0 10px">
            <span class="tag">${esc(orgTypeLabel(o.org_type))}</span>
            ${o.governorate ? `<span class="tag neutral">${esc(o.governorate)}</span>` : ''}
          </div>
          <h3>${esc(o.name)}</h3>
          <p>${esc((o.about || '').slice(0, 110))}</p>
          <div class="meta"><span class="tag amber">${num(o.services_count)} ${I18N.t('dir.services')}</span></div>
        </a>`).join('');
    } catch (e) {
      box.innerHTML = `<div class="empty-state">${esc(e.message)}</div>`;
    }
  }

  async function loadOpps() {
    const box = document.getElementById('opps');
    try {
      const { rows } = await API.get('/api/public/opportunities');
      if (!rows.length) {
        box.innerHTML = `<div class="empty-state"><b>${I18N.t('home.oppsTitle')}</b>${I18N.t('home.oppsEmpty')}</div>`;
        return;
      }
      box.innerHTML = rows.slice(0, 3).map((p) => `
        <a class="card hover" href="/organization.html?slug=${encodeURIComponent(p.org_slug)}">
          <div class="meta" style="margin:0 0 10px">
            <span class="tag">${esc(oppTypeLabel(p.type))}</span>
            ${p.is_remote ? `<span class="tag neutral">${I18N.t('opps.remote')}</span>` : ''}
          </div>
          <h3>${esc(p.title)}</h3>
          <p>${esc(p.org_name)}${p.governorate ? ' · ' + esc(p.governorate) : ''}</p>
        </a>`).join('');
    } catch (e) {
      box.innerHTML = `<div class="empty-state">${esc(e.message)}</div>`;
    }
  }

  async function loadTalents() {
    const box = document.getElementById('talentsGrid');
    try {
      const { rows } = await API.get('/api/public/talents');
      if (!rows.length) {
        box.innerHTML = `<div class="empty-state">${I18N.t('home.talentsEmpty')}</div>`;
        return;
      }
      box.innerHTML = rows.map((x) => `
        <div class="card">
          <div class="user-chip" style="margin-bottom:12px">
            <div class="avatar">${esc((x.first_name || '؟').charAt(0))}</div>
            <div><b>${esc(x.first_name)}</b><div class="small muted">${esc(x.city || x.governorate || '')}</div></div>
          </div>
          <p>${esc(x.public_headline || '')}</p>
          <div class="meta">${(x.skills || []).map((s) => `<span class="tag">${esc(s)}</span>`).join('')}</div>
        </div>`).join('');
    } catch (_) { box.innerHTML = ''; }
  }

  document.getElementById('heroSearch').addEventListener('submit', (e) => {
    e.preventDefault();
    const q = document.getElementById('heroSearchInput').value.trim();
    location.href = '/organizations.html' + (q ? '?q=' + encodeURIComponent(q) : '');
  });

  function loadAll() { loadHeroCard(); loadStats(); loadServices(); loadOrgs(); loadOpps(); loadTalents(); }
  loadAll();
  document.addEventListener('langchange', loadAll);
})();
