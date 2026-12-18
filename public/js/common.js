/* ShopEasy - shared frontend helpers: auth state, fetch wrapper, navbar, formatting, toasts. */
const TOKEN_KEY = 'shopeasy_token';
const USER_KEY = 'shopeasy_user';

const Auth = {
  get token() { return localStorage.getItem(TOKEN_KEY); },
  get user() { try { return JSON.parse(localStorage.getItem(USER_KEY)); } catch (e) { return null; } },
  get isLoggedIn() { return !!this.token; },
  save(token, user) { localStorage.setItem(TOKEN_KEY, token); localStorage.setItem(USER_KEY, JSON.stringify(user)); },
  saveUser(user) { localStorage.setItem(USER_KEY, JSON.stringify(user)); },
  clear() { localStorage.removeItem(TOKEN_KEY); localStorage.removeItem(USER_KEY); }, // AUTH-6: logout
};

class ApiError extends Error {
  constructor(message, status, data) { super(message); this.status = status; this.data = data; }
}

/** fetch wrapper: JSON in/out, adds the JWT, throws ApiError with the server's message. */
async function api(path, { method = 'GET', body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (Auth.token) headers.Authorization = 'Bearer ' + Auth.token;
  let res;
  try {
    res = await fetch('/api' + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch (e) {
    throw new ApiError('Cannot reach the server. Please check your connection.', 0);
  }
  let data = null;
  try { data = await res.json(); } catch (e) { /* empty body */ }
  if (res.status === 401 && Auth.token) { // token expired / invalid -> force re-login
    Auth.clear();
    location.href = '/login.html?next=' + encodeURIComponent(location.pathname + location.search);
    throw new ApiError('Session expired. Please log in again.', 401, data);
  }
  if (!res.ok) throw new ApiError((data && data.error) || 'Request failed', res.status, data);
  return data;
}

/** Escape text before putting it into innerHTML (prevents XSS). */
function esc(value) {
  return String(value === null || value === undefined ? '' : value)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function formatPrice(paise) {
  return '\u20B9' + (Number(paise) / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatDate(s) {
  if (!s) return '';
  return new Date(s.replace(' ', 'T') + 'Z').toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
}

const PLACEHOLDER = 'data:image/svg+xml;utf8,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="360"><rect width="100%" height="100%" fill="#e5e7eb"/>' +
  '<text x="50%" y="50%" fill="#9ca3af" font-family="sans-serif" font-size="28" text-anchor="middle" dominant-baseline="middle">No image</text></svg>');

function imgTag(url, alt) {
  return `<img src="${esc(url || PLACEHOLDER)}" alt="${esc(alt)}" loading="lazy" onerror="this.onerror=null;this.src=PLACEHOLDER">`;
}

function toast(message, type = 'info') {
  let box = document.getElementById('toast-container');
  if (!box) { box = document.createElement('div'); box.id = 'toast-container'; document.body.appendChild(box); }
  const t = document.createElement('div');
  t.className = 'toast toast-' + type;
  t.textContent = message;
  box.appendChild(t);
  setTimeout(() => t.remove(), 3500);
}

function showAlert(el, message, type = 'error') {
  el.className = 'alert alert-' + type;
  el.textContent = message;
  el.classList.remove('hidden');
}
function hideAlert(el) { el.classList.add('hidden'); }

/** Only allow same-site relative redirects (avoids open-redirect). */
function safeNext(next, fallback) {
  return next && next.startsWith('/') && !next.startsWith('//') ? next : fallback;
}

function statusBadge(status) { return `<span class="tag status-${esc(status)}">${esc(status)}</span>`; }

/** Numbered pagination. onChange(page) is called when the user picks a page. */
function renderPagination(el, page, totalPages, onChange) {
  if (totalPages <= 1) { el.innerHTML = ''; return; }
  let html = `<button data-p="${page - 1}" ${page === 1 ? 'disabled' : ''}>&laquo; Prev</button>`;
  for (let p = 1; p <= totalPages; p++) html += `<button data-p="${p}" class="${p === page ? 'current' : ''}">${p}</button>`;
  html += `<button data-p="${page + 1}" ${page === totalPages ? 'disabled' : ''}>Next &raquo;</button>`;
  el.innerHTML = html;
  el.onclick = (e) => {
    const b = e.target.closest('button[data-p]');
    if (b && !b.disabled) onChange(Number(b.dataset.p));
  };
}

/** Shared order summary markup (used by success page, My Orders and the admin order dialog). */
function orderDetailHtml(o) {
  const lines = o.items.map((i) => `
    <div class="order-line">
      <span>${esc(i.name)} <span class="muted">&times; ${i.quantity} @ ${formatPrice(i.unit_price)}</span></span>
      <strong>${formatPrice(i.line_total)}</strong>
    </div>`).join('');
  return `${lines}
    <div class="summary-row summary-total"><span>Total (${esc(o.payment_method)})</span><span>${formatPrice(o.total_amount)}</span></div>
    <p class="small muted" style="margin-bottom:0"><strong>Ship to:</strong> ${esc(o.shipping_name)}, ${esc(o.shipping_phone)}<br>
    ${esc(o.shipping_address)}, ${esc(o.shipping_city)} - ${esc(o.shipping_pincode)}</p>`;
}

/* ---------- Navbar ---------- */
function renderNavbar() {
  const host = document.getElementById('navbar');
  if (!host) return;
  const user = Auth.user;
  const here = location.pathname;
  const link = (href, text, extra = '') => `<a href="${href}" class="${here === href ? 'active' : ''}">${text}${extra}</a>`;
  let links = link('/index.html', 'Home');
  if (user && user.role === 'admin') {
    links += link('/admin/dashboard.html', 'Dashboard') + link('/admin/products.html', 'Products') +
      link('/admin/categories.html', 'Categories') + link('/admin/orders.html', 'Orders');
  } else if (user) {
    links += link('/cart.html', 'Cart', '<span class="badge" id="cart-badge"></span>') + link('/orders.html', 'My Orders') + link('/profile.html', 'Profile');
  }
  if (user) {
    links += `<span class="nav-user">Hi, ${esc(user.name.split(' ')[0])}</span><button class="linkbtn" id="logout-btn">Logout</button>`;
  } else {
    links += link('/login.html', 'Login') + link('/register.html', 'Register');
  }
  host.className = 'navbar';
  host.innerHTML = `<div class="nav-inner"><a class="brand" href="/index.html">Shop<span>Easy</span></a>
    <button class="nav-toggle" id="nav-toggle" aria-label="Menu">&#9776;</button>
    <nav class="nav-links" id="nav-links">${links}</nav></div>`;
  document.getElementById('nav-toggle').onclick = () => document.getElementById('nav-links').classList.toggle('open');
  const logout = document.getElementById('logout-btn');
  if (logout) logout.onclick = () => { Auth.clear(); location.href = '/login.html'; };
  if (user && user.role === 'customer') refreshCartBadge();
}

function setCartBadge(count) {
  const b = document.getElementById('cart-badge');
  if (b) b.textContent = count > 0 ? count : '';
}
async function refreshCartBadge() {
  try { setCartBadge((await api('/cart')).count); } catch (e) { /* ignore */ }
}

/**
 * Page guard. Redirects guests to login and wrong roles to home.
 * Re-checks the token with the server (never trust client-side role flags alone).
 */
async function requireAuth(role) {
  if (!Auth.isLoggedIn) {
    location.href = '/login.html?next=' + encodeURIComponent(location.pathname + location.search);
    return null;
  }
  try {
    const { user } = await api('/auth/me');
    Auth.saveUser(user);
    if (role && user.role !== role) {
      location.href = user.role === 'admin' ? '/admin/dashboard.html' : '/index.html';
      return null;
    }
    renderNavbar();
    return user;
  } catch (e) {
    Auth.clear();
    location.href = '/login.html';
    return null;
  }
}

/** Add to cart from any page (home, detail). Handles guests/admins/stock errors. */
async function addToCart(productId, quantity = 1) {
  const user = Auth.user;
  if (!Auth.isLoggedIn) { location.href = '/login.html?next=' + encodeURIComponent(location.pathname + location.search); return false; }
  if (user && user.role === 'admin') { toast('Admin accounts cannot place orders. Use a customer account.', 'error'); return false; }
  try {
    const cart = await api('/cart', { method: 'POST', body: { productId, quantity } });
    setCartBadge(cart.count);
    toast('Added to cart', 'success');
    return true;
  } catch (e) { toast(e.message, 'error'); return false; }
}

document.addEventListener('DOMContentLoaded', () => {
  renderNavbar();
  if (!document.querySelector('footer') && !document.body.dataset.nofooter) {
    const f = document.createElement('footer');
    f.textContent = '\u00A9 ShopEasy - internship demo project (Cash on Delivery only)';
    document.body.appendChild(f);
  }
});
