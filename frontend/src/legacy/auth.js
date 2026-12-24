(function () {
  'use strict';

  const API_BASE = '/api/auth';
  const openButton = document.getElementById('btnOpenAuth');
  const overlay = document.getElementById('authOverlay');
  if (!openButton || !overlay) {
    console.error('ไม่พบส่วนบัญชี WorkTime');
    return;
  }

  const modal = overlay.querySelector('.auth-modal');
  const accountLabel = document.getElementById('authCurrentAccount');
  const logoutButton = document.getElementById('btnConfirmLogout');
  let currentUser = null;
  let previousFocus = null;
  let busy = false;

  function setBusy(value) {
    busy = value;
    overlay.querySelectorAll('button, input').forEach(control => {
      control.disabled = value;
    });
    openButton.disabled = value;
  }

  function showScreen(name) {
    const screens = overlay.querySelectorAll('[data-auth-screen]');
    const target = Array.from(screens).find(item => item.dataset.authScreen === name);
    if (!target) return;
    screens.forEach(item => { item.hidden = item !== target; });
    clearFeedback();
    if (modal) modal.scrollTop = 0;
    const input = target.querySelector('input:not([type="hidden"])');
    if (input) input.focus();
  }

  function clearFeedback() {
    overlay.querySelectorAll('[data-auth-feedback]').forEach(item => {
      item.textContent = '';
      item.hidden = true;
    });
  }

  function feedback(form, message) {
    const target = form.querySelector('[data-auth-feedback]');
    if (!target) return;
    target.textContent = message;
    target.hidden = false;
  }

  function openModal(screen) {
    previousFocus = document.activeElement;
    overlay.classList.add('show');
    overlay.setAttribute('aria-hidden', 'false');
    document.body.classList.add('auth-modal-open');
    showScreen(screen || 'login');
  }

  function closeModal() {
    overlay.classList.remove('show');
    overlay.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('auth-modal-open');
    if (previousFocus instanceof HTMLElement) previousFocus.focus();
  }

  function getAccountText(user) {
    if (!user) return '';
    return user.email || user.phone || user.identifier || user.name || 'บัญชีที่เข้าสู่ระบบ';
  }

  function setAuthenticated(user) {
    currentUser = user || {};
    openButton.textContent = 'ออกจากระบบ';
    openButton.dataset.authenticated = 'true';
  }

  function setUnauthenticated() {
    currentUser = null;
    openButton.textContent = 'เข้าสู่ระบบ';
    delete openButton.dataset.authenticated;
  }

  async function request(path, options) {
    const response = await fetch(API_BASE + path, {
      credentials: 'include',
      ...options,
      headers: {
        ...(options && options.headers ? options.headers : {}),
        ...(options && options.body ? { 'Content-Type': 'application/json' } : {})
      }
    });
    let result = {};
    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      result = await response.json();
    }
    if (!response.ok) {
      const error = new Error(result.message || result.error || 'ดำเนินการไม่สำเร็จ กรุณาลองอีกครั้ง');
      error.status = response.status;
      throw error;
    }
    return result;
  }

  function validateRegistration(form) {
    const password = form.elements.password;
    const confirmation = form.elements.confirmPassword;
    if (!password || !confirmation) return true;
    if (password.value.length < 8) {
      feedback(form, 'รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร');
      password.focus();
      return false;
    }
    if (password.value !== confirmation.value) {
      feedback(form, 'รหัสผ่านทั้งสองช่องไม่ตรงกัน');
      confirmation.focus();
      return false;
    }
    const phone = form.elements.phone;
    if (phone) {
      const digits = phone.value.replace(/\D/g, '');
      if (digits.length < 9 || digits.length > 15) {
        feedback(form, 'กรุณากรอกเบอร์โทรศัพท์ให้ถูกต้อง');
        phone.focus();
        return false;
      }
    }
    return true;
  }

  async function loadSession() {
    try {
      const result = await request('/me', { method: 'GET' });
      if (result && result.user) setAuthenticated(result.user);
      else setUnauthenticated();
    } catch (error) {
      if (error.status !== 401 && error.status !== 404) {
        console.warn('ตรวจสอบสถานะบัญชีไม่สำเร็จ:', error.message);
      }
      setUnauthenticated();
    }
  }

  openButton.addEventListener('click', () => {
    if (busy) return;
    if (currentUser) {
      if (accountLabel) accountLabel.textContent = getAccountText(currentUser);
      openModal('logout-confirm');
    } else {
      openModal('login');
    }
  });

  overlay.addEventListener('click', async event => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target || busy) return;

    if (target.closest('[data-auth-close]') || target === overlay) {
      closeModal();
      return;
    }

    const nav = target.closest('[data-auth-go]');
    if (nav) {
      showScreen(nav.dataset.authGo);
      return;
    }

    const providerButton = target.closest('[data-auth-provider]');
    if (providerButton) {
      const provider = providerButton.dataset.authProvider;
      if (!['google', 'line', 'facebook'].includes(provider)) return;
      // Backend OAuth endpoint will redirect to the provider and return to this app.
      window.location.assign(API_BASE + '/oauth/' + encodeURIComponent(provider));
    }
  });

  overlay.addEventListener('submit', async event => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement) || !form.matches('[data-auth-form]')) return;
    event.preventDefault();
    if (busy || !form.reportValidity()) return;
    if (form.dataset.authAction === 'register' && !validateRegistration(form)) return;

    const action = form.dataset.authAction;
    const payload = action === 'login'
      ? { identifier: form.elements.identifier.value.trim(), password: form.elements.password.value }
      : action === 'register'
        ? {
            ...(form.elements.email ? { email: form.elements.email.value.trim().toLowerCase() } : {}),
            ...(form.elements.phone ? { phone: form.elements.phone.value.trim() } : {}),
            password: form.elements.password.value
          }
        : null;
    if (!payload || !['login', 'register'].includes(action)) return;

    setBusy(true);
    try {
      const result = await request('/' + action, {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      if (!result.user) throw new Error('เซิร์ฟเวอร์ไม่ได้ส่งข้อมูลบัญชีกลับมา');
      setAuthenticated(result.user);
      closeModal();
      form.reset();
    } catch (error) {
      feedback(form, error.message || 'ไม่สามารถดำเนินการได้ กรุณาลองอีกครั้ง');
    } finally {
      setBusy(false);
    }
  });

  if (logoutButton) {
    logoutButton.addEventListener('click', async () => {
      if (busy || !currentUser) return;
      setBusy(true);
      try {
        await request('/logout', { method: 'POST', body: JSON.stringify({}) });
        setUnauthenticated();
        closeModal();
        showScreen('login');
      } catch (error) {
        const question = overlay.querySelector('.auth-logout-question');
        if (question) question.textContent = error.message || 'ออกจากระบบไม่สำเร็จ กรุณาลองอีกครั้ง';
      } finally {
        setBusy(false);
      }
    });
  }

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && overlay.classList.contains('show') && !busy) closeModal();
  });

  // Read the server-side session on every page load; never trust local storage for auth.
  loadSession();
})();