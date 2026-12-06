/* ==========================================================
   يُسَر — organization.js (ملف مؤسسة)
   ========================================================== */
(async function () {
  'use strict';
  const box = document.getElementById('orgDetail');
  const slug = new URLSearchParams(location.search).get('slug');

  if (!slug) {
    box.innerHTML = `<div class="empty-state">${I18N.t('org.notFound')}</div>`;
    return;
  }

  let o;
  try {
    o = await API.get('/api/public/organizations/' + encodeURIComponent(slug));
  } catch (e) {
    box.innerHTML = `<div class="empty-state"><b>${I18N.t('org.notFound')}</b><a class="btn btn-outline btn-sm" href="/organizations.html" style="margin-top:12px">${I18N.t('nav.orgs')}</a></div>`;
    return;
  }

  const money = (min, max, cur) => {
    if (!min && !max) return '';
    const f = (v) => num(v);
    return min && max ? `${f(min)} – ${f(max)} ${cur || ''}` : `${f(min || max)} ${cur || ''}`;
  };

  box.innerHTML = `
    <div class="card" style="padding:32px;margin-bottom:22px">
      <div class="section-head" style="margin-bottom:12px">
        <div>
          <div class="meta" style="margin-bottom:10px">
            <span class="tag">${escapeHtml(orgTypeLabel(o.org_type))}</span>
            ${o.governorate ? `<span class="tag neutral">${escapeHtml(o.governorate)}</span>` : ''}
            <span class="badge badge-verified">${I18N.t('status.verified')}</span>
          </div>
          <h1 style="font-size:1.8rem;margin:0">${escapeHtml(o.name)}</h1>
          ${o.verified_at ? `<p class="small muted" style="margin-top:6px">${I18N.t('org.verifiedOn')} ${fmtDate(o.verified_at)}</p>` : ''}
        </div>
        <a class="btn btn-outline btn-sm" href="/organizations.html">← ${I18N.t('nav.orgs')}</a>
      </div>
      <p style="margin:0">${escapeHtml(o.about || '')}</p>
    </div>

    <div class="grid-2">
      <div class="card">
        <h3>${I18N.t('org.services')}</h3>
        ${o.services.length ? o.services.map((s) => `
          <div class="case-item">
            <div class="top"><b>${escapeHtml(s.title)}</b><span class="tag">${escapeHtml(s.category)}</span></div>
            <p class="small muted" style="margin:0">${escapeHtml(s.description || '')}</p>
            ${s.coverage ? `<div class="small muted" style="margin-top:6px">${escapeHtml(s.coverage)}</div>` : ''}
          </div>`).join('') : `<div class="empty-state">${I18N.t('org.noServices')}</div>`}
      </div>

      <div>
        <div class="card" style="margin-bottom:20px">
          <h3>${I18N.t('org.contact')}</h3>
          <p class="small" style="line-height:2.1">
            ${o.phone ? `📞 <span dir="ltr">${escapeHtml(o.phone)}</span><br>` : ''}
            ${o.email ? `✉️ <span dir="ltr">${escapeHtml(o.email)}</span><br>` : ''}
            ${o.address ? `📍 ${escapeHtml(o.address)}<br>` : ''}
            ${o.city ? `🏙️ ${escapeHtml(o.city)}<br>` : ''}
            ${o.website ? `🌐 <a href="${escapeHtml(o.website)}" target="_blank" rel="noopener" style="color:var(--green)">${I18N.t('org.website')}</a>` : ''}
          </p>
        </div>

        <div class="card">
          <h3>${I18N.t('org.opps')}</h3>
          ${o.opportunities.length ? o.opportunities.map((p) => `
            <div class="case-item">
              <div class="top"><b>${escapeHtml(p.title)}</b><span class="tag">${escapeHtml(oppTypeLabel(p.type))}</span></div>
              <p class="small muted" style="margin:0">${escapeHtml((p.description || '').slice(0, 140))}</p>
              <div class="meta">
                ${p.is_remote ? `<span class="tag neutral">${I18N.t('opps.remote')}</span>` : ''}
                ${money(p.salary_min, p.salary_max, p.currency) ? `<span class="tag amber">${money(p.salary_min, p.salary_max, p.currency)}</span>` : ''}
                ${p.deadline ? `<span class="tag neutral">${I18N.t('opps.deadline')}: ${fmtDate(p.deadline)}</span>` : ''}
              </div>
            </div>`).join('') : `<div class="empty-state">${I18N.t('home.oppsEmpty')}</div>`}
        </div>
      </div>
    </div>`;
})();
