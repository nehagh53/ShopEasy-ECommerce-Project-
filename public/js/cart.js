/* Cart page: list, change quantity, remove, totals. */
const box = document.getElementById('cart');

function render(cart) {
  setCartBadge(cart.count);
  if (cart.items.length === 0) {
    box.innerHTML = '<div class="empty card"><p>Your cart is empty.</p><a class="btn" href="/index.html">Continue shopping</a></div>';
    return;
  }
  const blocked = cart.items.some((i) => !i.is_active || i.stock < i.quantity);
  const rows = cart.items.map((i) => {
    const problem = !i.is_active ? 'No longer available' : i.stock < i.quantity ? `Only ${i.stock} in stock` : '';
    return `<tr data-id="${i.id}">
      <td><div class="cell-product">${imgTag(i.image_url, i.name)}<div><a href="/product.html?id=${i.product_id}">${esc(i.name)}</a>
        ${problem ? `<div class="field-error">${esc(problem)}</div>` : ''}</div></div></td>
      <td>${formatPrice(i.price)}</td>
      <td><div class="qty"><button data-act="dec" ${i.quantity <= 1 ? 'disabled' : ''} aria-label="Decrease">&minus;</button>
        <span>${i.quantity}</span>
        <button data-act="inc" ${i.quantity >= i.stock ? 'disabled' : ''} aria-label="Increase">+</button></div></td>
      <td><strong>${formatPrice(i.line_total)}</strong></td>
      <td><button class="btn btn-danger btn-sm" data-act="remove">Remove</button></td></tr>`;
  }).join('');
  box.innerHTML = `<div class="two-col">
    <div class="table-wrap"><table><thead><tr><th>Product</th><th>Unit price</th><th>Quantity</th><th>Line total</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>
    <aside class="card"><h2>Order summary</h2>
      <div class="summary-row"><span>Items</span><span>${cart.count}</span></div>
      <div class="summary-row summary-total"><span>Grand total</span><span>${formatPrice(cart.total)}</span></div>
      <p class="small muted">Payment: Cash on Delivery</p>
      ${blocked ? '<div class="alert alert-error">Fix the highlighted items before checkout.</div>' : ''}
      <a class="btn btn-block ${blocked ? 'hidden' : ''}" href="/checkout.html">Proceed to Checkout</a>
    </aside></div>`;
}

async function load() {
  try { render(await api('/cart')); } catch (e) { box.innerHTML = `<div class="alert alert-error">${esc(e.message)}</div>`; }
}

box.addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-act]');
  if (!btn) return;
  const row = btn.closest('tr');
  const id = row.dataset.id;
  const qty = Number(row.querySelector('.qty span').textContent);
  btn.disabled = true;
  try {
    if (btn.dataset.act === 'remove') { render(await api('/cart/' + id, { method: 'DELETE' })); toast('Item removed', 'info'); }
    else render(await api('/cart/' + id, { method: 'PUT', body: { quantity: qty + (btn.dataset.act === 'inc' ? 1 : -1) } }));
  } catch (err) { toast(err.message, 'error'); load(); }
});

requireAuth('customer').then((u) => { if (u) load(); });
