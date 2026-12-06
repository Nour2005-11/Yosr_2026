/* ==========================================================
   يُسَر — portal.js (بوابة المستفيد)
   ========================================================== */
(async function () {
  'use strict';

  let data;
  try {
    data = await API.get('/api/portal/me');
  } catch (e) {
    if (e.status === 401) location.replace('/login.html');
    else {
      document.getElementById('cases').innerHTML =
        `<div class="empty-state">${escapeHtml(e.message)}</div>`;
    }
    return;
  }

  /* الصورة الشخصية */
  (async function avatarInit() {
    const box = document.getElementById('avatar');
    const input = document.getElementById('avatarFile');
    if (!box || !input) return;
    const me = await API.get('/api/me').catch(() => null);
    if (me && me.avatar) box.outerHTML = `<img class="avatar-img" id="avatar" src="${escapeHtml(me.avatar)}" alt="">`;

    input.addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const fd = new FormData();
      fd.append('file', file);
      try {
        const res = await fetch('/api/upload?type=avatar', { method: 'POST', body: fd, credentials: 'same-origin' });
        const data2 = await res.json();
        if (!res.ok) throw new Error(data2.error || 'فشل رفع الصورة');
        await API.patch('/api/me/avatar', { avatar_url: data2.url });
        const img = document.getElementById('avatar');
        if (img.tagName === 'IMG') img.src = data2.url;
        else img.outerHTML = `<img class="avatar-img" id="avatar" src="${escapeHtml(data2.url)}" alt="">`;
        toast('تم تحديث صورتك');
      } catch (err) { toast(err.message, 'error'); }
    });
  })();

  const b = data.beneficiary;

  /* الترويسة */
  document.getElementById('hello').textContent = b.full_name;
  document.getElementById('sideName').textContent = b.full_name;
  document.getElementById('sideMeta').textContent = [b.governorate, b.city].filter(Boolean).join(' · ');
  document.getElementById('avatar').textContent = b.full_name.trim().charAt(0);

  /* النموذج */
  const pCity = document.getElementById('p_city');
  const pGov = document.getElementById('p_gov');
  const pPhone = document.getElementById('p_phone');
  const pVis = document.getElementById('p_visibility');
  const pHeadline = document.getElementById('p_headline');
  pCity.value = b.city || '';
  pPhone.value = b.phone || '';
  pVis.value = b.visibility || 'private';
  pHeadline.value = b.public_headline || '';

  await fillGovernorates(pGov);
  pGov.value = b.governorate_id || '';

  const visLabel = () => ({ private: I18N.t('reg.visPrivate'), organizations: I18N.t('reg.visOrgs'), public: I18N.t('reg.visPublic') }[pVis.value]);
  document.getElementById('kVis').textContent = visLabel();

  function renderCases() {
    const box = document.getElementById('cases');
    document.getElementById('kCases').textContent = num(data.cases.length);
    document.getElementById('kResolved').textContent = num(data.cases.filter((c) => ['resolved', 'closed'].includes(c.status)).length);

    if (!data.cases.length) {
      box.innerHTML = `<div class="empty-state">${I18N.t('portal.noCases')}</div>`;
      return;
    }
    box.innerHTML = data.cases.map((c) => `
      <div class="case-item">
        <div class="top">
          <div><b>${escapeHtml(c.title)}</b><div class="case-code">${escapeHtml(c.code)} · ${fmtDate(c.created_at)}</div></div>
          ${statusBadge(c.status)}
        </div>
        <div class="meta">
          ${c.category ? `<span class="tag">${escapeHtml(c.category)}</span>` : ''}
          ${c.org_name ? `<span class="tag amber">${escapeHtml(c.org_name)}</span>` : ''}
          <span class="tag neutral">${I18N.t('portal.priority')}: ${I18N.t('priority.' + c.priority)}</span>
        </div>
      </div>`).join('');
  }
  renderCases();

  document.getElementById('profileForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const box = document.getElementById('profileAlert');
    box.className = 'alert';
    try {
      await API.patch('/api/portal/me', {
        city: pCity.value,
        governorate_id: pGov.value || null,
        phone: pPhone.value,
        visibility: pVis.value,
        public_headline: pHeadline.value,
      });
      box.textContent = I18N.t('portal.updated');
      box.className = 'alert show ok';
      document.getElementById('kVis').textContent = visLabel();
    } catch (err) {
      box.textContent = err.message;
      box.className = 'alert show';
    }
  });

  /* فئات الخدمات */
  const cat = document.getElementById('r_category');
  try {
    const { rows } = await API.get('/api/public/services');
    cat.innerHTML = `<option value="">${I18N.t('common.choose')}</option>` +
      rows.map((c) => `<option value="${c.id}">${escapeHtml(c.name_ar)}</option>`).join('');
  } catch (_) { /* تجاهل */ }

  document.getElementById('requestForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const box = document.getElementById('requestAlert');
    box.className = 'alert';
    const btn = e.target.querySelector('button[type=submit], button:not([type])');
    btn.disabled = true;
    try {
      const c = await API.post('/api/portal/requests', {
        title: document.getElementById('r_title').value,
        category_id: cat.value || null,
        priority: document.getElementById('r_priority').value,
        description: document.getElementById('r_desc').value,
      });
      data.cases.unshift({ ...c, priority: document.getElementById('r_priority').value });
      renderCases();
      e.target.reset();
      box.textContent = `${I18N.t('portal.code')}: ${c.code}`;
      box.className = 'alert show ok';
    } catch (err) {
      box.textContent = err.message;
      box.className = 'alert show';
    } finally {
      btn.disabled = false;
    }
  });

  document.addEventListener('langchange', () => {
    document.getElementById('kVis').textContent = visLabel();
    fillGovernorates(pGov).then(() => { pGov.value = b.governorate_id || ''; });
    renderCases();
  });
})();
