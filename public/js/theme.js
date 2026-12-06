/* ==========================================================
   يُسَر — theme.js
   الوضع الليلي/النهاري: يتبع إعداد النظام أول مرة، ثم يتذكّر اختيار المستخدم
   ========================================================== */
(function () {
  'use strict';

  const KEY = 'yosr-theme';
  const root = document.documentElement;

  function systemTheme() {
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  function apply(theme) {
    root.dataset.theme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#0E1513' : '#0F6B55');
    document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
      btn.setAttribute('aria-label', theme === 'dark' ? 'التبديل إلى الوضع النهاري' : 'التبديل إلى الوضع الليلي');
      btn.setAttribute('title', btn.getAttribute('aria-label'));
    });
  }

  window.setTheme = function (theme) {
    localStorage.setItem(KEY, theme);
    apply(theme);
    if (window.API && document.body.dataset.user) {
      API.patch('/api/me/prefs', { a11y_prefs: { theme } }).catch(() => {});
    }
  };

  window.toggleTheme = function () {
    setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark');
  };

  apply(localStorage.getItem(KEY) || systemTheme());

  /* متابعة تغيّر إعداد النظام ما دام المستخدم لم يختر يدوياً */
  if (window.matchMedia) {
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
      if (!localStorage.getItem(KEY)) apply(e.matches ? 'dark' : 'light');
    });
  }

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-theme-toggle]');
    if (btn) { e.preventDefault(); window.toggleTheme(); }
  });
})();
