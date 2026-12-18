/* Login + Register forms with client-side validation (the server validates again). */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const alertBox = document.getElementById('alert');

function setErrors(errors) {
  document.querySelectorAll('.field-error').forEach((el) => { el.textContent = errors[el.dataset.for] || ''; });
  return Object.keys(errors).length === 0;
}
const val = (id) => document.getElementById(id).value.trim();

async function submit(path, body, btn) {
  hideAlert(alertBox);
  btn.disabled = true;
  const label = btn.textContent;
  btn.textContent = 'Please wait...';
  try {
    const { token, user } = await api(path, { method: 'POST', body });
    Auth.save(token, user);
    const next = safeNext(new URLSearchParams(location.search).get('next'), user.role === 'admin' ? '/admin/dashboard.html' : '/index.html');
    location.href = next;
  } catch (e) {
    showAlert(alertBox, e.message);
    btn.disabled = false;
    btn.textContent = label;
  }
}

if (Auth.isLoggedIn && Auth.user) location.replace(Auth.user.role === 'admin' ? '/admin/dashboard.html' : '/index.html');

const loginForm = document.getElementById('login-form');
if (loginForm) {
  loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const errors = {};
    if (!EMAIL_RE.test(val('email'))) errors.email = 'Enter a valid email address';
    if (!document.getElementById('password').value) errors.password = 'Password is required';
    if (!setErrors(errors)) return;
    submit('/auth/login', { email: val('email'), password: document.getElementById('password').value }, document.getElementById('submit'));
  });
}

const registerForm = document.getElementById('register-form');
if (registerForm) {
  registerForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const pw = document.getElementById('password').value;
    const errors = {};
    if (val('name').length < 2) errors.name = 'Name must be at least 2 characters';
    if (!EMAIL_RE.test(val('email'))) errors.email = 'Enter a valid email address';
    if (pw.length < 6) errors.password = 'Password must be at least 6 characters';
    if (document.getElementById('confirm').value !== pw) errors.confirm = 'Passwords do not match';
    if (!setErrors(errors)) return;
    submit('/auth/register', { name: val('name'), email: val('email'), password: pw }, document.getElementById('submit'));
  });
}
