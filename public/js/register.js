/* ==========================================================
   يُسَر — register.js
   ثلاث حالات تسجيل: مستفيد، مؤسسة، متطوع
   ========================================================== */
(function () {
  'use strict';

  const tabs = document.getElementById('regTabs');
  const forms = { ben: document.getElementById('formBen'), org: document.getElementById('formOrg'), vol: document.getElementById('formVol') };

  function show(tab) {
    tabs.querySelectorAll('button').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
    Object.entries(forms).forEach(([k, f]) => { f.hidden = k !== tab; });
    history.replaceState(null, '', '#' + tab);
  }
  tabs.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-tab]');
    if (b) show(b.dataset.tab);
  });
  if (['ben', 'org', 'vol'].includes(location.hash.slice(1))) show(location.hash.slice(1));

  fillGovernorates(document.getElementById('b_gov'));
  fillGovernorates(document.getElementById('o_gov'));
  document.addEventListener('langchange', () => {
    fillGovernorates(document.getElementById('b_gov'));
    fillGovernorates(document.getElementById('o_gov'));
  });

  function alertFor(id, message, ok) {
    const box = document.getElementById(id);
    box.textContent = message;
    box.className = 'alert show' + (ok ? ' ok' : '');
    box.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  async function submit(form, alertId, url, payload, successKey) {
    const box = document.getElementById(alertId);
    box.className = 'alert';
    const btn = form.querySelector('button[type=submit]');
    btn.disabled = true;
    try {
      const res = await API.post(url, payload);
      alertFor(alertId, res.message || I18N.t(successKey), true);
      form.reset();
      return res;
    } catch (err) {
      alertFor(alertId, err.message, false);
    } finally {
      btn.disabled = false;
    }
  }

  forms.ben.addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      full_name: document.getElementById('b_name').value,
      birth_date: document.getElementById('b_birth').value || null,
      gender: document.getElementById('b_gender').value || null,
      governorate_id: document.getElementById('b_gov').value || null,
      city: document.getElementById('b_city').value,
      phone: document.getElementById('b_phone').value,
      email: document.getElementById('b_email').value,
      password: document.getElementById('b_password').value,
      visibility: document.getElementById('b_visibility').value,
      public_headline: document.getElementById('b_headline').value,
      consent: document.getElementById('b_consent').checked,
      locale: I18N.lang,
    };
    const res = await submit(forms.ben, 'alertBen', '/api/register/beneficiary', payload, 'reg.successBen');
    if (res) setTimeout(() => { location.href = '/login.html'; }, 1600);
  });

  document.getElementById('o_name').addEventListener('blur', (e) => {
    const slug = document.getElementById('o_slug');
    if (!slug.value) slug.value = e.target.value.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  });

  forms.org.addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      org_name: document.getElementById('o_name').value,
      slug: document.getElementById('o_slug').value,
      org_type: document.getElementById('o_type').value,
      license_no: document.getElementById('o_license').value,
      governorate_id: document.getElementById('o_gov').value || null,
      city: document.getElementById('o_city').value,
      contact_name: document.getElementById('o_contact').value,
      phone: document.getElementById('o_phone').value,
      email: document.getElementById('o_email').value,
      password: document.getElementById('o_password').value,
      website: document.getElementById('o_website').value,
      about: document.getElementById('o_about').value,
      consent: document.getElementById('o_consent').checked,
    };
    await submit(forms.org, 'alertOrg', '/api/register/organization', payload, 'reg.successOrg');
  });

  forms.vol.addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      full_name: document.getElementById('v_name').value,
      city: document.getElementById('v_city').value,
      email: document.getElementById('v_email').value,
      phone: document.getElementById('v_phone').value,
      password: document.getElementById('v_password').value,
      skills: document.getElementById('v_skills').value,
      consent: document.getElementById('v_consent').checked,
    };
    const res = await submit(forms.vol, 'alertVol', '/api/register/volunteer', payload, 'reg.successVol');
    if (res) setTimeout(() => { location.href = '/login.html'; }, 1600);
  });
})();
