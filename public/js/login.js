/* ==========================================================
   يُسَر — login.js
   حساب واحد لكل الأدوار، والتحويل حسب الدور
   ========================================================== */
(function () {
  'use strict';

  const form = document.getElementById('loginForm');
  const alertBox = document.getElementById('loginAlert');
  const submit = document.getElementById('submitBtn');

  function showError(msg) {
    alertBox.textContent = msg;
    alertBox.className = 'alert show';
  }

  API.get('/api/me').then((me) => location.replace(me.home || '/')).catch(() => {});

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    alertBox.className = 'alert';

    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    if (!email || !password) return showError(I18N.lang === 'en' ? 'Enter your email and password' : 'أدخلي البريد وكلمة المرور');

    submit.disabled = true;
    submit.textContent = I18N.t('common.loading');
    try {
      const res = await API.post('/api/login', { email, password });
      location.replace(res.redirect || '/');
    } catch (err) {
      showError(err.message || 'تعذّر تسجيل الدخول');
      submit.disabled = false;
      submit.textContent = I18N.t('login.submit');
    }
  });
})();
