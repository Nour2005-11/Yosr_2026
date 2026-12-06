/* ==========================================================
   يُسَر — news.js (لوحة الإدارة)
   إنشاء الأخبار ونشرها، والنشر يرسل إشعاراً لكل المستخدمين
   ========================================================== */
(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);
  let filter = '';
  let rows = [];

  const STATUS = {
    draft: { label: 'مسودة', cls: 'pending' },
    published: { label: 'منشور', cls: 'verified' },
    archived: { label: 'مؤرشف', cls: 'suspended' },
  };

  function resetForm() {
    $('postId').value = '';
    $('title').value = '';
    $('excerpt').value = '';
    $('body').value = '';
    $('cover').value = '';
    $('publishBtn').textContent = 'نشر + إشعار الجميع';
    $('title').focus();
  }

  function fillForm(row) {
    $('postId').value = row.id;
    $('title').value = row.title || '';
    $('excerpt').value = row.excerpt || '';
    $('body').value = row.body || '';
    $('cover').value = row.cover_url || '';
    $('publishBtn').textContent = row.status === 'published' ? 'حفظ التعديلات' : 'نشر + إشعار الجميع';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function render() {
    const tbody = $('newsTable').querySelector('tbody');
    if (!rows.length) {
      tbody.innerHTML = '<tr><td colspan="5" class="empty">ما في أخبار بعد — اكتبي أول خبر فوق.</td></tr>';
      return;
    }
    tbody.innerHTML = rows.map((r) => {
      const st = STATUS[r.status] || { label: r.status, cls: '' };
      const actions = [
        `<button class="btn btn-outline btn-sm" data-edit="${r.id}">تعديل</button>`,
        r.status !== 'published'
          ? `<button class="btn btn-success btn-sm" data-publish="${r.id}">نشر</button>`
          : `<button class="btn btn-outline btn-sm" data-unpublish="${r.id}">إرجاع لمسودة</button>`,
        r.status === 'published'
          ? `<a class="btn btn-ghost btn-sm" target="_blank" href="/updates.html#${escapeHtml(r.slug)}">عرض</a>`
          : '',
        `<button class="btn btn-danger btn-sm" data-del="${r.id}">حذف</button>`,
      ].join(' ');
      return `<tr>
        <td><b>${escapeHtml(r.title)}</b>${r.excerpt ? `<div class="hint" style="font-size:.8rem;color:var(--muted)">${escapeHtml(r.excerpt)}</div>` : ''}</td>
        <td><span class="badge ${st.cls}">${st.label}</span></td>
        <td>${escapeHtml(r.author || '—')}</td>
        <td>${fmtDate(r.published_at || r.created_at)}</td>
        <td><div class="toolbar" style="justify-content:flex-end">${actions}</div></td>
      </tr>`;
    }).join('');
  }

  async function load() {
    try {
      const data = await API.get('/api/news' + (filter ? '?status=' + filter : ''));
      rows = data.rows;
      render();
    } catch (e) {
      toast(e.message, 'error');
    }
  }

  /* حفظ / نشر */
  $('newsForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const status = e.submitter?.dataset.status || 'draft';
    const payload = {
      title: $('title').value.trim(),
      excerpt: $('excerpt').value.trim(),
      body: $('body').value,
      cover_url: $('cover').value.trim(),
      status,
    };
    if (!payload.title) return toast('العنوان مطلوب', 'error');

    const id = $('postId').value;
    const btn = e.submitter;
    if (btn) btn.disabled = true;
    try {
      const saved = id ? await API.patch('/api/news/' + id, payload) : await API.post('/api/news', payload);
      if (saved.notified) {
        toast(`تم النشر، ووصل إشعار لـ ${saved.notified} مستخدم`, '');
      } else {
        toast(status === 'published' ? 'تم الحفظ' : 'تم حفظ المسودة');
      }
      resetForm();
      await load();
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      if (btn) btn.disabled = false;
    }
  });

  $('resetBtn').addEventListener('click', resetForm);

  /* أزرار الجدول */
  $('newsTable').addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const id = b.dataset.edit || b.dataset.publish || b.dataset.unpublish || b.dataset.del;
    const row = rows.find((r) => r.id === id);
    if (!row) return;

    try {
      if (b.dataset.edit) return fillForm(row);
      if (b.dataset.publish) {
        const r = await API.patch('/api/news/' + id, { status: 'published' });
        toast(`تم النشر، ووصل إشعار لـ ${r.notified} مستخدم`);
      }
      if (b.dataset.unpublish) {
        await API.patch('/api/news/' + id, { status: 'draft' });
        toast('رجع الخبر مسودة');
      }
      if (b.dataset.del) {
        if (!confirm(`حذف "${row.title}"؟`)) return;
        await API.del('/api/news/' + id);
        toast('تم الحذف');
      }
      await load();
    } catch (err) {
      toast(err.message, 'error');
    }
  });

  /* تصفية */
  $('statusSeg').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    filter = b.dataset.status;
    $('statusSeg').querySelectorAll('button').forEach((x) => x.classList.toggle('active', x === b));
    load();
  });

  load();
})();
