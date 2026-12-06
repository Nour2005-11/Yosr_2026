/* ==========================================================
   يُسَر — organizations.js
   ========================================================== */
(function () {
  'use strict';

  const table = document.querySelector('#orgTable tbody');
  const seg = document.getElementById('seg');
  const search = document.getElementById('search');
  const modal = document.getElementById('modal');
  const form = document.getElementById('orgForm');
  const alertBox = document.getElementById('formAlert');

  let status = new URLSearchParams(location.search).get('status') || '';
  let timer = null;

  const ORG_TYPES = {
    ngo: 'جمعية أهلية', rehab_center: 'مركز تأهيل', school: 'مركز تعليمي',
    employer: 'صاحب عمل', gov: 'جهة حكومية',
  };
  const statusBadge = (s) => `<span class="badge badge-${s}">${
    { pending: 'بانتظار المراجعة', verified: 'معتمدة', rejected: 'مرفوضة', suspended: 'موقوفة' }[s] || s
  }</span>`;

  /* ---------- التحميل ---------- */
  async function load() {
    table.innerHTML = '<tr><td colspan="7" class="empty">جارٍ التحميل…</td></tr>';
    const qs = new URLSearchParams();
    if (status) qs.set('status', status);
    if (search.value.trim()) qs.set('q', search.value.trim());
    try {
      const { rows, total } = await API.get('/api/organizations?' + qs);
      render(rows, total);
    } catch (e) {
      table.innerHTML = `<tr><td colspan="7" class="empty">${escapeHtml(e.message)}</td></tr>`;
    }
  }

  function render(rows, total) {
    if (!rows.length) {
      table.innerHTML = '<tr><td colspan="7" class="empty">لا توجد مؤسسات مطابقة</td></tr>';
      return;
    }
    table.innerHTML = rows.map((o) => `
      <tr data-id="${o.id}">
        <td><b>${escapeHtml(o.name)}</b><div class="muted-sm" dir="ltr">${escapeHtml(o.slug)}</div></td>
        <td>${ORG_TYPES[o.org_type] || '—'}</td>
        <td>${escapeHtml(o.governorate || '—')}${o.city ? `<div class="muted-sm">${escapeHtml(o.city)}</div>` : ''}</td>
        <td dir="ltr" class="muted-sm">${escapeHtml(o.phone || o.email || '—')}</td>
        <td>${o.cases_count}</td>
        <td>${statusBadge(o.status)}</td>
        <td class="row-actions">
          ${o.status === 'pending' ? `
            <button class="btn btn-success btn-xs" data-act="verified">اعتماد</button>
            <button class="btn btn-danger btn-xs" data-act="rejected">رفض</button>` : ''}
          ${o.status === 'verified' ? `<button class="btn btn-outline btn-xs" data-act="suspended">تعليق</button>` : ''}
          ${o.status === 'rejected' || o.status === 'suspended' ? `<button class="btn btn-success btn-xs" data-act="verified">إعادة اعتماد</button>` : ''}
        </td>
      </tr>`).join('') + `<tr class="total-row"><td colspan="7">إجمالي النتائج: ${total}</td></tr>`;
  }

  /* ---------- الحالة ---------- */
  seg.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-status]');
    if (!b) return;
    seg.querySelectorAll('button').forEach((x) => x.classList.toggle('active', x === b));
    status = b.dataset.status;
    load();
  });

  search.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(load, 300);
  });

  /* ---------- نافذة التغيير ---------- */
  const statusModal = document.getElementById('statusModal');
  let pending = null;

  table.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-act]');
    if (!btn) return;
    const id = btn.closest('tr').dataset.id;
    const name = btn.closest('tr').querySelector('b').textContent;
    pending = { id, status: btn.dataset.act };
    const titles = { verified: 'اعتماد المؤسسة', rejected: 'رفض المؤسسة', suspended: 'تعليق المؤسسة' };
    document.getElementById('statusTitle').textContent = titles[pending.status];
    document.getElementById('statusText').textContent = `المؤسسة: ${name}`;
    document.getElementById('statusNote').value = '';
    document.getElementById('noteField').style.display = pending.status === 'verified' ? 'none' : '';
    statusModal.classList.add('open');
  });

  function closeStatus() { statusModal.classList.remove('open'); pending = null; }
  document.getElementById('statusClose').onclick = closeStatus;
  document.getElementById('statusCancel').onclick = closeStatus;

  document.getElementById('statusConfirm').onclick = async (e) => {
    if (!pending) return;
    const note = document.getElementById('statusNote').value.trim();
    if (pending.status !== 'verified' && !note) return toast('اكتبي سبب القرار', 'error');
    e.target.disabled = true;
    try {
      await API.patch(`/api/organizations/${pending.id}/status`, { status: pending.status, note });
      toast('تم تحديث حالة المؤسسة');
      closeStatus();
      load();
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      e.target.disabled = false;
    }
  };

  /* ---------- النموذج ---------- */
  async function openModal() {
    form.reset();
    alertBox.classList.remove('show');
    modal.classList.add('open');
    if (!form.dataset.govs) {
      try {
        const { governorates } = await API.get('/api/meta');
        const sel = document.getElementById('governorate_id');
        sel.innerHTML = '<option value="">— اختاري —</option>' +
          governorates.map((g) => `<option value="${g.id}">${escapeHtml(g.name_ar)}</option>`).join('');
        form.dataset.govs = '1';
      } catch (_) { /* تجاهل */ }
    }
  }
  function closeModal() { modal.classList.remove('open'); }

  document.getElementById('addBtn').onclick = openModal;
  document.getElementById('modalClose').onclick = closeModal;
  document.getElementById('cancelBtn').onclick = closeModal;
  modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });

  /* توليد الرابط المختصر من الاسم الإنجليزي إن وُجد */
  document.getElementById('name').addEventListener('blur', (e) => {
    const slug = document.getElementById('slug');
    if (!slug.value) {
      slug.value = e.target.value.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    }
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    alertBox.classList.remove('show');
    const body = Object.fromEntries(new FormData(form).entries());
    if (!/^[a-z0-9-]+$/.test(body.slug)) {
      alertBox.textContent = 'الرابط المختصر: حروف إنجليزية صغيرة وأرقام وشرطات فقط';
      alertBox.classList.add('show');
      return;
    }
    const btn = document.getElementById('saveBtn');
    btn.disabled = true;
    try {
      await API.post('/api/organizations', body);
      toast('أُضيفت المؤسسة بحالة «بانتظار المراجعة»');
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
