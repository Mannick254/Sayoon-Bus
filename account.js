// ===================================
// Sayoon Frontend Script (Modular)
// ===================================

// -------------------------
// Config & Token Management
// -------------------------

const API_BASE = '/api'; // adjust if needed (e.g., 'https://sayoon.co.ke/api')

// Prefer httpOnly cookies for JWT (set by backend). If using localStorage:
const tokenStore = {
  get() {
    return localStorage.getItem('token');
  },
  set(token) {
    localStorage.setItem('token', token);
  },
  clear() {
    localStorage.removeItem('token');
  },
};

// -------------------------
// DOM Utilities
// -------------------------

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => document.querySelectorAll(selector);

function show(id) {
  const el = document.getElementById(id);
  if (el) el.style.display = 'block';
}
function hide(id) {
  const el = document.getElementById(id);
  if (el) el.style.display = 'none';
}

function setText(id, text) {
  const el = document.getElementById(id);
  if (el) el.textContent = text;
}

function setValue(id, value) {
  const el = document.getElementById(id);
  if (el) el.value = value;
}

function setSrc(id, src) {
  const el = document.getElementById(id);
  if (el) el.src = src;
}

// -------------------------
// Validation Helpers
// -------------------------

const validators = {
  isEmail(email) {
    return /^\S+@\S+\.\S+$/.test(email);
  },
  isPasswordStrong(password) {
    return password.length >= 8;
  },
  isNonEmpty(str) {
    return str && str.trim().length > 0;
  },
};

// -------------------------
// UI Feedback
// -------------------------

function inlineError(id, message) {
  // Render an inline error near a field or a general area
  const el = document.getElementById(id);
  if (!el) {
    alert(message);
    return;
  }
  el.textContent = message;
  el.style.color = '#b00020';
}

function clearError(id) {
  const el = document.getElementById(id);
  if (el) el.textContent = '';
}

function toast(message) {
  // Simple fallback; replace with a proper toast UI as needed
  alert(message);
}

// -------------------------
// API Fetch Wrapper
// -------------------------

async function apiFetch(path, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  const token = tokenStore.get();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  let data;
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    data = await res.json();
  } else {
    data = { message: await res.text() };
  }

  if (!res.ok) {
    const errorMsg = data?.error || data?.message || 'Request failed';
    throw new Error(errorMsg);
  }

  return data;
}

// -------------------------
// Auth Handlers
// -------------------------

function initLogin() {
  const loginForm = document.getElementById('login-form');
  if (!loginForm) return;

  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearError('login-error');

    const email = document.getElementById('login-email')?.value.trim();
    const password = document.getElementById('login-password')?.value.trim();

    if (!validators.isNonEmpty(email) || !validators.isNonEmpty(password)) {
      inlineError('login-error', 'Please enter both email and password');
      return;
    }
    if (!validators.isEmail(email)) {
      inlineError('login-error', 'Please enter a valid email address');
      return;
    }

    try {
      const data = await apiFetch('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });

      toast(`Login successful! Welcome ${data.user.name}`);
      tokenStore.set(data.token);

      // Update UI sections
      hide('login-section');
      hide('register-section');
      show('profile-section');

      // Populate profile
      await populateProfile();
    } catch (err) {
      inlineError('login-error', err.message);
      console.error('Login error:', err);
    }
  });
}

function initRegister() {
  const registerForm = document.getElementById('register-form');
  if (!registerForm) return;

  registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearError('register-error');

    const name = document.getElementById('register-name')?.value.trim();
    const email = document.getElementById('register-email')?.value.trim();
    const mobile = document.getElementById('register-mobile')?.value.trim();
    const password = document.getElementById('register-password')?.value.trim();

    if (!validators.isNonEmpty(name) || !validators.isNonEmpty(email) || !validators.isNonEmpty(mobile) || !validators.isNonEmpty(password)) {
      inlineError('register-error', 'Please fill in all fields');
      return;
    }
    if (!validators.isEmail(email)) {
      inlineError('register-error', 'Please enter a valid email address');
      return;
    }
    if (!validators.isPasswordStrong(password)) {
      inlineError('register-error', 'Password must be at least 8 characters long');
      return;
    }

    try {
      await apiFetch('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, password, mobile }),
      });

      toast('Registration successful! Please login.');
      hide('register-section');
      show('login-section');
    } catch (err) {
      inlineError('register-error', err.message);
      console.error('Registration error:', err);
    }
  });
}

// -------------------------
// Profile: Fetch & Save
// -------------------------

async function populateProfile() {
  try {
    const profile = await apiFetch('/profile', { method: 'GET' });
    setValue('name', profile.name || '');
    setValue('mobile', profile.mobile || '');
    setValue('email', profile.email || '');
    if (profile.avatarUrl) {
      setSrc('user-avatar', profile.avatarUrl);
      const avatarEl = document.getElementById('user-avatar');
      const defaultEl = document.getElementById('default-avatar');
      if (avatarEl) avatarEl.style.display = 'inline-block';
      if (defaultEl) defaultEl.style.display = 'none';
    }
  } catch (err) {
    console.error('Profile fetch error:', err);
    inlineError('profile-error', 'Could not load profile. Please try again.');
  }
}

function initProfileSave() {
  const saveBtn = document.getElementById('save-profile');
  if (!saveBtn) return;

  saveBtn.addEventListener('click', async () => {
    clearError('profile-error');

    const name = document.getElementById('name')?.value.trim();
    const mobile = document.getElementById('mobile')?.value.trim();
    const email = document.getElementById('email')?.value.trim();

    if (!validators.isNonEmpty(name) || !validators.isNonEmpty(mobile) || !validators.isNonEmpty(email)) {
      inlineError('profile-error', 'Please fill in all fields');
      return;
    }
    if (!validators.isEmail(email)) {
      inlineError('profile-error', 'Please enter a valid email address');
      return;
    }

    try {
      const updated = await apiFetch('/profile', {
        method: 'PUT',
        body: JSON.stringify({ name, mobile, email }),
      });
      toast('Profile saved successfully');
      // Re-populate to ensure UI reflects backend canonical data
      setValue('name', updated.name || name);
      setValue('mobile', updated.mobile || mobile);
      setValue('email', updated.email || email);
    } catch (err) {
      inlineError('profile-error', err.message);
      console.error('Profile save error:', err);
    }
  });
}

// -------------------------
// Avatar Upload + Crop
// -------------------------

function initAvatarUpload() {
  const uploadPhoto = document.getElementById('upload-photo');
  const userAvatar = document.getElementById('user-avatar');
  const defaultAvatar = document.getElementById('default-avatar');
  const cropCanvas = document.getElementById('crop-canvas');

  if (!uploadPhoto) return;
  uploadPhoto.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!cropCanvas) {
      inlineError('profile-error', 'Crop canvas not found');
      return;
    }
    const ctx = cropCanvas.getContext('2d');
    if (!ctx) {
      inlineError('profile-error', 'Canvas context unavailable');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = async () => {
        const size = Math.min(img.width, img.height);
        cropCanvas.width = size;
        cropCanvas.height = size;

        ctx.clearRect(0, 0, size, size);
        ctx.drawImage(
          img,
          (img.width - size) / 2,
          (img.height - size) / 2,
          size,
          size,
          0,
          0,
          size,
          size
        );

        // Update UI with preview
        const dataUrl = cropCanvas.toDataURL('image/png');
        if (userAvatar) {
          userAvatar.src = dataUrl;
          userAvatar.style.display = 'inline-block';
        }
        if (defaultAvatar) defaultAvatar.style.display = 'none';

        // Upload to backend as Blob
        try {
          const blob = await new Promise((resolve) => cropCanvas.toBlob(resolve, 'image/png'));
          if (!blob) throw new Error('Failed to create avatar image');

          const formData = new FormData();
          formData.append('avatar', blob, 'avatar.png');

          const token = tokenStore.get();
          const res = await fetch(`${API_BASE}/profile/avatar`, {
            method: 'POST',
            headers: token ? { Authorization: `Bearer ${token}` } : {},
            body: formData,
          });

          if (!res.ok) {
            const errText = await res.text();
            throw new Error(errText || 'Avatar upload failed');
          }

          const { avatarUrl } = await res.json();
          if (avatarUrl && userAvatar) userAvatar.src = avatarUrl;
          toast('Avatar updated successfully');
        } catch (err) {
          inlineError('profile-error', err.message);
          console.error('Avatar upload error:', err);
        }
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  });
}

// -------------------------
// Booking History Actions
// -------------------------

function initBookingActions() {
  const container = document.getElementById('booking-history');
  if (!container) return;

  container.addEventListener('click', async (e) => {
    const btn = e.target.closest('.btn');
    if (!btn) return;

    // Expect data attributes: data-action, data-id
    const action = btn.getAttribute('data-action') || btn.textContent.trim();
    const bookingId = btn.getAttribute('data-id');
    if (!bookingId) {
      inlineError('booking-error', 'Booking ID missing');
      return;
    }

    try {
      if (action === 'Download Ticket') {
        // GET ticket (PDF or URL)
        const data = await apiFetch(`/bookings/${bookingId}/ticket`, { method: 'GET' });
        // For PDF file: open or download
        if (data.url) {
          window.open(data.url, '_blank');
        } else {
          toast('Ticket downloaded');
        }
      } else if (action === 'Cancel') {
        await apiFetch(`/bookings/${bookingId}/cancel`, { method: 'POST' });
        toast('Booking cancelled');
        // Optionally remove booking from UI
        const row = btn.closest('.booking-row');
        if (row) row.remove();
      }
    } catch (err) {
      inlineError('booking-error', err.message);
      console.error('Booking action error:', err);
    }
  });
}

// -------------------------
// Payment Method Save
// -------------------------

function initPaymentMethods() {
  const paymentForm = document.querySelector('#payment-methods form');
  if (!paymentForm) return;

  paymentForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearError('payment-error');

    const method = document.getElementById('payment')?.value;
    if (!validators.isNonEmpty(method)) {
      inlineError('payment-error', 'Please select a payment method');
      return;
    }

    try {
      await apiFetch('/payment-method', {
        method: 'POST',
        body: JSON.stringify({ method }),
      });
      toast(`Payment method saved: ${method}`);
    } catch (err) {
      inlineError('payment-error', err.message);
      console.error('Payment method error:', err);
    }
  });
}

// -------------------------
// Loyalty & Promo Codes
// -------------------------

function initLoyaltyPromo() {
  const loyaltyForm = document.querySelector('#loyalty form');
  if (!loyaltyForm) return;

  loyaltyForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearError('promo-error');

    const promo = document.getElementById('promo')?.value.trim();
    if (!validators.isNonEmpty(promo)) {
      inlineError('promo-error', 'Please enter a promo code');
      return;
    }

    try {
      const data = await apiFetch('/promo/validate', {
        method: 'POST',
        body: JSON.stringify({ code: promo }),
      });
      // Example: data = { valid: true, discount: 10, message: 'Applied' }
      if (data.valid) {
        setText('promo-result', `Promo applied: ${data.discount}% off`);
        toast(`Promo code applied: ${promo}`);
      } else {
        inlineError('promo-error', data.message || 'Invalid promo code');
      }
    } catch (err) {
      inlineError('promo-error', err.message);
      console.error('Promo validate error:', err);
    }
  });
}

// -------------------------
// Session & Init
// -------------------------

function initSessionUI() {
  const token = tokenStore.get();
  if (token) {
    hide('login-section');
    hide('register-section');
    show('profile-section');
    populateProfile().catch(() => {});
  } else {
    show('login-section');
    show('register-section');
    hide('profile-section');
  }

  const logoutBtn = document.getElementById('logout');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      tokenStore.clear();
      show('login-section');
      show('register-section');
      hide('profile-section');
      toast('Logged out');
    });
  }
}

function init() {
  initSessionUI();
  initLogin();
  initRegister();
  initProfileSave();
  initAvatarUpload();
  initBookingActions();
  initPaymentMethods();
  initLoyaltyPromo();
}

document.addEventListener('DOMContentLoaded', init);
