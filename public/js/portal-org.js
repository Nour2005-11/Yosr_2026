/* ==========================================================
   يُسَر — portal-org.js (بوابة المؤسسة)
   ========================================================== */
(async function () {
  'use strict';

  let data;
  try {
    data = await API.get('/api/portal/org');
  } catch (e) {
    if (e.status === 401) location.replace('/login.html');
    else document.getElementById('orgName').textContent = e.message;
    return;
  }

  const o = data.organization;

  document.getElementById('orgName').textContent = o.name;
  document.getElementById('orgStatus').innerHTML = `${statusBadge(o.status)} <span class="small muted">${escapeHtml(o.governorate || '')}</span>`;
  document.getElementById('kServices').textContent = num(data.stats.services);
  document.getElementById('kOpps').textContent = num(data.stats.opportunities);
  document.getElementById('kCases').textContent = num(data.stats.cases);
  document.getElementById('kOpen').textContent = num(data.stats.cases_open);

  if (o.status !== 'verified') {
    const note = document.getElementById('pendingNote');
    note.style.display = '';
    note.textContent = I18N.t('portalOrg.pendingNote');
  }

  const fields = {
    city: document.getElementById('o_city'),
    phone: document.getElementById('o_phone'),
    email: document.getElementById('o_email'),
    website: document.getElementById('o_website'),
    about: document.getElementById('o_about'),
  };
  fields.city.value = o.city || '';
  fields.phone.value = o.phone || '';
  fields.email.value = o.email || '';
  fields.website.value = o.website || '';
  fields.about.value = o.about || '';

  const gov = document.getElementById('o_gov');
  await fillGovernorates(gov);
  gov.value = o.governorate_id || '';

  document.getElementById('orgForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const box = document.getElementById('orgAlert');
    box.className = 'alert';
    try {
      await API.patch('/api/portal/org', {
        city: fields.city.value, phone: fields.phone.value, email: fields.email.value,
        website: fields.website.value, about: fields.about.value, governorate_id: gov.value || null,
      });
      box.textContent = I18N.t('portal.updated');
      box.className = 'alert show ok';
    } catch (err) {
      box.textContent = err.message;
      box.className = 'alert show';
    }
  });

  function renderOpps() {
    const box = document.getElementById('opps');
    if (!data.opportunities.length) {
      box.innerHTML = `<div class="empty-state">${I18N.t('portalOrg.noOpps')}</div>`;
      return;
    }
    box.innerHTML = `
      <div class="table-wrap">
        <table class="data">
          <thead><tr><th>${I18N.t('portalOrg.title_opp')}</th><th>${I18N.t('portalOrg.type')}</th><th>${I18N.t('portalOrg.status')}</th><th>${I18N.t('portalOrg.deadline')}</th><th></th></tr></thead>
          <tbody>
            ${data.opportunities.map((p) => `
              <tr>
                <td><b>${escapeHtml(p.title)}</b></td>
                <td>${escapeHtml(oppTypeLabel(p.type))}</td>
                <td>${statusBadge(p.status)}</td>
                <td>${p.deadline ? fmtDate(p.deadline) : '—'}</td>
                <td>${p.status === 'open' ? `<button class="btn btn-outline btn-xs" data-close="${p.id}">${I18N.t('portalOrg.closeOpp')}</button>` : ''}</td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>`;
  }
  renderOpps();

  document.getElementById('opps').addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-close]');
    if (!btn) return;
    btn.disabled = true;
    try {
      await API.patch(`/api/portal/org/opportunities/${btn.dataset.close}/status`, { status: 'closed' });
      const p = data.opportunities.find((x) => x.id === btn.dataset.close);
      if (p) p.status = 'closed';
      renderOpps();
    } catch (err) {
      toast(err.message, 'error');
      btn.disabled = false;
    }
  });

  function renderCases() {
    const box = document.getElementById('cases');
    if (!data.cases.length) {
      box.innerHTML = `<div class="empty-state">${I18N.t('portalOrg.noCases')}</div>`;
      return;
    }
    box.innerHTML = `
      <div class="table-wrap">
        <table class="data">
          <thead><tr><th>${I18N.t('portal.code')}</th><th>${I18N.t('portal.requestTitle')}</th><th>${I18N.t('common.name')}</th><th>${I18N.t('common.governorate')}</th><th>${I18N.t('portalOrg.status')}</th></tr></thead>
          <tbody>
            ${data.cases.map((c) => `
              <tr>
                <td class="case-code">${escapeHtml(c.code)}</td>
                <td><b>${escapeHtml(c.title)}</b><div class="small muted">${escapeHtml(c.category || '')}</div></td>
                <td>${escapeHtml(c.beneficiary)}</td>
                <td>${escapeHtml(c.governorate || '—')}</td>
                <td>${statusBadge(c.status)}</td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>`;
  }
  renderCases();

  /* نشر فرصة */
  const pGov = document.getElementById('p_gov');
  await fillGovernorates(pGov);

  document.getElementById('oppForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const box = document.getElementById('oppAlert');
    box.className = 'alert';
    const btn = e.target.querySelector('button[type=submit], button:not([type])');
    btn.disabled = true;
    try {
      const p = await API.post('/api/portal/org/opportunities', {
        title: document.getElementById('p_title').value,
        type: document.getElementById('p_type').value,
        governorate_id: pGov.value || null,
        seats: document.getElementById('p_seats').value || null,
        deadline: document.getElementById('p_deadline').value || null,
        description: document.getElementById('p_desc').value,
        is_remote: document.getElementById('p_remote').checked,
      });
      data.opportunities.unshift({ ...p, type: document.getElementById('p_type').value, deadline: document.getElementById('p_deadline').value });
      renderOpps();
      document.getElementById('kOpps').textContent = num(data.opportunities.length);
      e.target.reset();
      box.textContent = I18N.t('portal.updated');
      box.className = 'alert show ok';
    } catch (err) {
      box.textContent = err.message;
      box.className = 'alert show';
    } finally {
      btn.disabled = false;
    }
  });

  document.addEventListener('langchange', () => {
    renderOpps();
    renderCases();
    document.getElementById('kOpen').textContent = num(data.stats.cases_open);
  });
})();
