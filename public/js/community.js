/* ==========================================================
   يُسَر — community.js
   منشورات المستفيدين: طلب دعم / عمل / خبر، مع صورة اختيارية
   ========================================================== */
(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const feed = $('feed');
  let me = null;
  let kind = '';
  let imageUrl = null;

  const KIND_LABEL = { support: 'طلب دعم', work: 'أبحث عن عمل', news: 'خبر' };
  const KIND_CLASS = { support: 'amber', work: 'green', news: 'blue' };
  const SUPPORT_LABEL = {
    financial: 'دعم مالي', equipment: 'أدوات ومساعدات', medical: 'علاج طبي',
    education: 'تعليم وتدريب', transport: 'مواصلات', housing: 'سكن',
    employment: 'توظيف', companionship: 'مرافقة ودعم نفسي',
  };

  function avatarHtml(url, name, cls) {
    if (url) return `<img class="avatar-img ${cls || ''}" src="${escapeHtml(url)}" alt="">`;
    return `<div class="avatar ${cls || ''}">${escapeHtml((name || '؟').trim().charAt(0))}</div>`;
  }

  function timeAgo(value) {
    const d = new Date(value);
    const diff = (Date.now() - d.getTime()) / 1000;
    if (diff < 60) return 'الآن';
    if (diff < 3600) return `قبل ${Math.floor(diff / 60)} دقيقة`;
    if (diff < 86400) return `قبل ${Math.floor(diff / 3600)} ساعة`;
    if (diff < 604800) return `قبل ${Math.floor(diff / 86400)} يوم`;
    return fmtDate(value);
  }

  function card(p) {
    const mine = me && p.author_id === me.id;
    const tags = (p.support_types || [])
      .map((t) => `<span class="tag">${escapeHtml(SUPPORT_LABEL[t] || t)}</span>`).join('');
    return `
      <article class="post-card">
        <header>
          ${avatarHtml(p.author_avatar, p.author_name, 'sm')}
          <div class="post-meta">
            <b>${escapeHtml(p.author_name)}</b>
            <span>${timeAgo(p.created_at)}${p.governorate ? ' · ' + escapeHtml(p.governorate) : ''}${p.visibility !== 'public' ? ' · ' + (p.visibility === 'private' ? 'خاص' : 'للمؤسسات') : ''}</span>
          </div>
          <span class="post-kind ${KIND_CLASS[p.kind] || ''}">${KIND_LABEL[p.kind] || p.kind}</span>
        </header>
        ${p.title ? `<h3>${escapeHtml(p.title)}</h3>` : ''}
        <p class="post-body">${escapeHtml(p.body).replace(/\n/g, '<br>')}</p>
        ${tags ? `<div class="tags">${tags}</div>` : ''}
        ${p.image_url ? `<img class="post-image" src="${escapeHtml(p.image_url)}" alt="" loading="lazy">` : ''}
        <footer>
          ${mine ? `<button class="btn btn-danger btn-xs" data-del="${p.id}">حذف</button>` : ''}
          ${mine ? `<span class="post-hint">منشورك</span>` : ''}
        </footer>
      </article>`;
  }

  async function loadFeed() {
    const qs = new URLSearchParams();
    if (kind) qs.set('kind', kind);
    if ($('feedGov').value) qs.set('gov', $('feedGov').value);
    feed.innerHTML = `<div class="empty-state">${I18N.t('common.loading')}</div>`;
    try {
      const { rows } = await API.get('/api/community?' + qs.toString());
      if (!rows.length) {
        feed.innerHTML = '<div class="empty-state">ما في منشورات بعد — كوني أول وحدة تشارك.</div>';
        return;
      }
      feed.innerHTML = rows.map(card).join('');
    } catch (e) {
      feed.innerHTML = `<div class="empty-state">${escapeHtml(e.message)}</div>`;
    }
  }

  async function loadMeta() {
    const { rows } = await API.get('/api/public/governorates');
    $('gov').innerHTML = '<option value="">— اختياري —</option>' +
      rows.map((g) => `<option value="${g.id}">${escapeHtml(g.name_ar)}</option>`).join('');
    $('feedGov').innerHTML = '<option value="">كل المحافظات</option>' +
      rows.map((g) => `<option value="${g.id}">${escapeHtml(g.name_ar)}</option>`).join('');
  }

  /* رفع الصورة */
  $('image').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    $('fileName').textContent = 'جارٍ الرفع…';
    const fd = new FormData();
    fd.append('file', file);
    try {
      const res = await fetch('/api/upload?type=post', { method: 'POST', body: fd, credentials: 'same-origin' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'فشل الرفع');
      imageUrl = data.url;
      $('fileName').textContent = 'تمت إضافة الصورة ✓';
    } catch (err) {
      imageUrl = null;
      $('fileName').textContent = err.message;
    }
  });

  /* نشر */
  $('postForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = $('publishBtn');
    const support_types = [...document.querySelectorAll('#supportChips input:checked')].map((c) => c.value);
    btn.disabled = true;
    try {
      await API.post('/api/community', {
        kind: $('kind').value,
        title: $('title').value.trim(),
        body: $('body').value.trim(),
        support_types,
        governorate_id: $('gov').value ? Number($('gov').value) : null,
        image_url: imageUrl,
        visibility: $('visibility').value,
      });
      toast('تم نشر منشورك');
      $('postForm').reset();
      imageUrl = null;
      $('fileName').textContent = '';
      loadFeed();
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      btn.disabled = false;
    }
  });

  $('kind').addEventListener('change', () => {
    $('supportBox').hidden = $('kind').value !== 'support';
  });

  $('kindSeg').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    kind = b.dataset.kind;
    $('kindSeg').querySelectorAll('button').forEach((x) => x.classList.toggle('active', x === b));
    loadFeed();
  });
  $('feedGov').addEventListener('change', loadFeed);

  feed.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-del]');
    if (!b) return;
    if (!confirm('حذف المنشور؟')) return;
    try {
      await API.del('/api/community/' + b.dataset.del);
      toast('تم الحذف');
      loadFeed();
    } catch (err) { toast(err.message, 'error'); }
  });

  (async function init() {
    await loadMeta();
    try {
      me = await API.get('/api/me');
      $('composer').hidden = false;
      $('myAvatar').outerHTML = avatarHtml(me.avatar, me.name, 'sm').replace('class="avatar sm"', 'class="avatar sm" id="myAvatar"');
    } catch (_) {
      $('guestCta').hidden = false;
    }
    loadFeed();
  })();
})();
