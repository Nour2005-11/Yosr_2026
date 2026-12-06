/* ==========================================================
   يُسَر — beneficiaries.js
   ========================================================== */
(function () {
  'use strict';

  const table = document.querySelector('#benTable tbody');
  const search = document.getElementById('search');
  const modal = document.getElementById('modal');
  const form = document.getElementById('benForm');
  const alertBox = document.getElementById('formAlert');
  let timer = null;

  const VIS = { private: 'خاص', organizations: 'للمؤسسات', public: 'عام' };

  async function load() {
    table.innerHTML = '<tr><td colspan="7" class="empty">جارٍ التحميل…</td></tr>';
    const qs = new URLSearchParams();
    if (search.value.trim()) qs.set('q', search.value.trim());
    try {
      const { rows } = await API.get('/api/beneficiaries?' + qs);
      if (!rows.length) {
        table.innerHTML = '<tr><td colspan="7" class="empty">لا يوجد مستفيدون بعد</td></tr>';
        return;
      }
      table.innerHTML = rows.map((b) => `
        <tr>
          <td><b>${escapeHtml(b.full_name)}</b>${b.public_headline ? `<div class="muted-sm">${escapeHtml(b.public_headline)}</div>` : ''}</td>
          <td>${b.age ?? '—'}</td>
          <td>${b.gender === 'male' ? 'ذكر' : b.gender === 'female' ? 'أنثى' : '—'}</td>
          <td>${escapeHtml(b.governorate || '—')}</td>
          <td><span class="badge badge-${b.visibility === 'public' ? 'verified' : 'neutral'}">${VIS[b.visibility] || b.visibility}</span></td>
          <td>${b.cases_count}</td>
          <td>${fmtDate(b.created_at)}</td>
        </tr>`).join('');
    } catch (e) {
      table.innerHTML = `<tr><td colspan="7" class="empty">${escapeHtml(e.message)}</td></tr>`;
    }
  }

  search.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(load, 300);
  });

  async function openModal() {
    form.reset();
    alertBox.classList.remove('show');
    modal.classList.add('open');
    if (!form.dataset.govs) {
      try {
        const { governorates } = await API.get('/api/meta');
        document.getElementById('governorate_id').innerHTML =
          '<option value="">—</option>' + governorates.map((g) => `<option value="${g.id}">${escapeHtml(g.name_ar)}</option>`).join('');
        form.dataset.govs = '1';
      } catch (_) { /* تجاهل */ }
    }
  }
  const closeModal = () => modal.classList.remove('open');

  document.getElementById('addBtn').onclick = openModal;
  document.getElementById('modalClose').onclick = closeModal;
  document.getElementById('cancelBtn').onclick = closeModal;
  modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    alertBox.classList.remove('show');
    const body = Object.fromEntries(new FormData(form).entries());
    const btn = document.getElementById('saveBtn');
    btn.disabled = true;
    try {
      await API.post('/api/beneficiaries', body);
      toast('تم تسجيل المستفيد');
      closeModal();
      load();
    } catch (err) {
      alertBox.textContent = err.message;
      alertBox.classList.add('show');
    } finally {
      btn.disabled = false;
    }
  });

  load();
})();
