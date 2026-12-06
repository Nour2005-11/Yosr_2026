/* ==========================================================
   يُسَر — opportunities.js
   ========================================================== */
(function () {
  'use strict';

  const list = document.getElementById('list');
  const q = document.getElementById('q');
  const gov = document.getElementById('gov');
  const type = document.getElementById('type');
  let timer = null;

  const money = (min, max, cur) => {
    if (!min && !max) return '';
    return min && max ? `${num(min)} – ${num(max)} ${cur || ''}` : `${num(min || max)} ${cur || ''}`;
  };

  async function load() {
    list.innerHTML = `<div class="empty-state">${I18N.t('common.loading')}</div>`;
    const qs = new URLSearchParams();
    if (q.value.trim()) qs.set('q', q.value.trim());
    if (gov.value) qs.set('gov', gov.value);
    if (type.value) qs.set('type', type.value);
    try {
      const { rows } = await API.get('/api/public/opportunities?' + qs);
      if (!rows.length) {
        list.innerHTML = `<div class="empty-state"><b>${I18N.t('opps.empty')}</b></div>`;
        return;
      }
      list.innerHTML = rows.map((p) => `
        <div class="card hover">
          <div class="meta" style="margin:0 0 10px">
            <span class="tag">${escapeHtml(oppTypeLabel(p.type))}</span>
            ${p.is_remote ? `<span class="tag neutral">${I18N.t('opps.remote')}</span>` : ''}
            ${p.governorate ? `<span class="tag neutral">${escapeHtml(p.governorate)}</span>` : ''}
          </div>
          <h3>${escapeHtml(p.title)}</h3>
          <p>${escapeHtml((p.description || '').slice(0, 180))}</p>
          <div class="meta">
            ${money(p.salary_min, p.salary_max, p.currency) ? `<span class="tag amber">${I18N.t('opps.salary')}: ${money(p.salary_min, p.salary_max, p.currency)}</span>` : ''}
            ${p.seats ? `<span class="tag neutral">${I18N.t('opps.seats')}: ${num(p.seats)}</span>` : ''}
            ${p.deadline ? `<span class="tag neutral">${I18N.t('opps.deadline')}: ${fmtDate(p.deadline)}</span>` : ''}
          </div>
          ${p.accessibility_notes ? `<p class="small muted" style="margin-top:10px">♿ ${escapeHtml(p.accessibility_notes)}</p>` : ''}
          <div style="margin-top:14px"><a class="btn btn-outline btn-sm" href="/organization.html?slug=${encodeURIComponent(p.org_slug)}">${escapeHtml(p.org_name)}</a></div>
        </div>`).join('');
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
