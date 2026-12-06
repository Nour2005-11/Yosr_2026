/* ==========================================================
   يُسَر — api.js
   طبقة موحّدة للاتصال بالخادم
   ========================================================== */
(function (global) {
  'use strict';

  async function request(path, options = {}) {
    const opts = {
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      ...options,
    };
    if (opts.body && typeof opts.body !== 'string') {
      opts.body = JSON.stringify(opts.body);
    }
    const res = await fetch(path, opts);
    let data = null;
    try { data = await res.json(); } catch (_) { /* رد فارغ */ }

    if (!res.ok) {
      const err = new Error(data?.error || `خطأ ${res.status}`);
      err.status = res.status;
      err.data = data;
      throw err;
    }
    return data;
  }

  global.API = {
    get: (p) => request(p),
    post: (p, body) => request(p, { method: 'POST', body }),
    patch: (p, body) => request(p, { method: 'PATCH', body }),
    del: (p) => request(p, { method: 'DELETE' }),
  };

  /* تنبيهات سريعة */
  global.toast = function (message, type = '') {
    let wrap = document.querySelector('.toast-wrap');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.className = 'toast-wrap';
      document.body.appendChild(wrap);
    }
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = message;
    wrap.appendChild(el);
    setTimeout(() => el.remove(), 3600);
  };

  /* أدوات تنسيق */
  global.fmtDate = function (value) {
    if (!value) return '—';
    const d = new Date(value);
    return d.toLocaleDateString('ar-PS', { year: 'numeric', month: 'short', day: 'numeric' });
  };

  global.escapeHtml = function (str) {
    return String(str ?? '').replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[c]));
  };
})(window);
