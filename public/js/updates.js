/* ==========================================================
   يُسَر — updates.js
   عرض الأخبار المنشورة من قاعدة البيانات
   ========================================================== */
(async function () {
  'use strict';
  const box = document.getElementById('newsList');

  function paragraph(text) {
    return escapeHtml(text || '')
      .split(/\n{2,}/)
      .map((p) => `<p>${p.replace(/\n/g, '<br>')}</p>`)
      .join('');
  }

  async function load() {
    try {
      const { rows } = await API.get('/api/public/news');
      if (!rows.length) {
        box.innerHTML = `<div class="empty-state">${I18N.t('news.empty')}</div>`;
        return;
      }
      box.innerHTML = rows.map((n) => `
        <article class="news-card ${n.cover_url ? '' : 'no-cover'}" id="${escapeHtml(n.slug)}">
          ${n.cover_url ? `<img class="news-cover" src="${escapeHtml(n.cover_url)}" alt="" loading="lazy">` : ''}
          <div class="news-body">
            <time class="news-date">${fmtDate(n.published_at)}</time>
            <h3>${escapeHtml(n.title)}</h3>
            ${n.excerpt ? `<p class="news-excerpt">${escapeHtml(n.excerpt)}</p>` : ''}
            <div class="news-text">${paragraph(n.body)}</div>
          </div>
        </article>`).join('');

      if (location.hash) {
        const el = document.getElementById(location.hash.slice(1));
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    } catch (e) {
      box.innerHTML = `<div class="empty-state">${escapeHtml(e.message)}</div>`;
    }
  }

  load();
  document.addEventListener('langchange', load);
})();
