/* Checkout: validate shipping details, show summary, place COD order. */
const alertBox = document.getElementById('alert');
const form = document.getElementById('checkout-form');
const val = (id) => document.getElementById(id).value.trim();

function setErrors(errors) {
  document.querySelectorAll('.field-error').forEach((el) => { el.textContent = errors[el.dataset.for] || ''; });
  return Object.keys(errors).length === 0;
}

function validateForm() {
  const e = {};
  if (val('name').length < 2) e.name = 'Enter your full name';
  if (!/^[6-9]\d{9}$/.test(val('phone'))) e.phone = 'Enter a valid 10-digit mobile number';
  if (val('address').length < 5) e.address = 'Enter your full address (min 5 characters)';
  if (val('city').length < 2) e.city = 'Enter your city';
  if (!/^\d{6}$/.test(val('pincode'))) e.pincode = 'PIN code must be exactly 6 digits';
  return e;
}

async function init() {
  const user = await requireAuth('customer');
  if (!user) return;
  document.getElementById('name').value = user.name || '';
  document.getElementById('phone').value = user.phone || '';
  document.getElementById('address').value = user.address || '';
  try {
    const cart = await api('/cart');
    if (cart.items.length === 0) { location.replace('/cart.html'); return; }
    document.getElementById('summary').innerHTML = `<h2>Order summary</h2>` +
      cart.items.map((i) => `<div class="order-line"><span>${esc(i.name)} <span class="muted">&times; ${i.quantity}</span></span><span>${formatPrice(i.line_total)}</span></div>`).join('') +
      `<div class="summary-row summary-total"><span>Total</span><span>${formatPrice(cart.total)}</span></div>
       <p class="small muted">Payment: Cash on Delivery</p><a href="/cart.html" class="small">Edit cart</a>`;
  } catch (e) { showAlert(alertBox, e.message); }
}

form.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  hideAlert(alertBox);
  if (!setErrors(validateForm())) return;
  const btn = document.getElementById('place');
  btn.disabled = true; btn.textContent = 'Placing order...';
  try {
    const { order } = await api('/orders', { method: 'POST', body: {
      name: val('name'), phone: val('phone'), address: val('address'), city: val('city'), pincode: val('pincode'),
    } });
    location.href = '/success.html?id=' + order.id;
  } catch (e) {
    showAlert(alertBox, e.message);
    btn.disabled = false; btn.textContent = 'Place order';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
});
init();
