/* ==========================================================
   يُسَر — directory.js (دليل المؤسسات)
   ========================================================== */
(function () {
  'use strict';

  const list = document.getElementById('list');
  const q = document.getElementById('q');
  const gov = document.getElementById('gov');
  const type = document.getElementById('type');
  let timer = null;

  const params = new URLSearchParams(location.search);
  if (params.get('q')) q.value = params.get('q');
  if (params.get('type')) type.value = params.get('type');
  const serviceFilter = params.get('service') || '';

  async function load() {
    list.innerHTML = `<div class="empty-state">${I18N.t('common.loading')}</div>`;
    const qs = new URLSearchParams();
    if (q.value.trim()) qs.set('q', q.value.trim());
    if (gov.value) qs.set('gov', gov.value);
    if (type.value) qs.set('type', type.value);
    if (serviceFilter) qs.set('service', serviceFilter);
    try {
      const { rows } = await API.get('/api/public/organizations?' + qs);
      if (!rows.length) {
        list.innerHTML = `<div class="empty-state"><b>${I18N.t('dir.empty')}</b></div>`;
        return;
      }
      list.innerHTML = rows.map((o) => `
        <a class="card hover" href="/organization.html?slug=${encodeURIComponent(o.slug)}">
          <div class="meta" style="margin:0 0 10px">
            <span class="tag">${escapeHtml(orgTypeLabel(o.org_type))}</span>
            ${o.governorate ? `<span class="tag neutral">${escapeHtml(o.governorate)}</span>` : ''}
          </div>
          <h3>${escapeHtml(o.name)}</h3>
          <p>${escapeHtml((o.about || '').slice(0, 130))}</p>
          <div class="meta">
            <span class="tag amber">${num(o.services_count)} ${I18N.t('dir.services')}</span>
            <span class="tag neutral">${num(o.opportunities_count)} ${I18N.t('nav.opps')}</span>
          </div>
        </a>`).join('');
    } catch (e) {
      list.innerHTML = `<div class="empty-state">${escapeHtml(e.message)}</div>`;
    }
  }

  q.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(load, 300); });
  gov.addEventListener('change', load);
  type.addEventListener('change', load);

  fillGovernorates(gov, true).then(load);
  document.addEventListener('langchange', () => fillGovernorates(gov, true).then(load));
})();
