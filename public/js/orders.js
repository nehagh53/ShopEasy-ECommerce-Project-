/* My Orders: list with status badges, expandable details, cancel while "Placed". */
const list = document.getElementById('list');
let page = 1;

function card(o) {
  return `<div class="card order-card" data-id="${o.id}">
    <div class="order-head">
      <div><strong>Order #${o.id}</strong> <span class="muted small">&middot; ${esc(formatDate(o.created_at))}</span></div>
      <div>${statusBadge(o.status)}</div>
    </div>
    <div class="order-head" style="margin-top:.5rem">
      <span class="muted">${o.item_count} item(s) &middot; <strong>${formatPrice(o.total_amount)}</strong></span>
      <span class="actions">
        <button class="btn btn-outline btn-sm" data-act="toggle">View details</button>
        ${o.status === 'Placed' ? '<button class="btn btn-danger btn-sm" data-act="cancel">Cancel order</button>' : ''}
      </span>
    </div>
    <div class="order-detail hidden"></div></div>`;
}

async function load() {
  list.innerHTML = '<div class="loading">Loading orders...</div>';
  try {
    const data = await api('/orders?page=' + page + '&limit=10');
    list.innerHTML = data.orders.length ? data.orders.map(card).join('')
      : '<div class="empty card"><p>You have not placed any orders yet.</p><a class="btn" href="/index.html">Start shopping</a></div>';
    renderPagination(document.getElementById('pagination'), data.page, data.totalPages, (p) => { page = p; load(); });
  } catch (e) { list.innerHTML = `<div class="alert alert-error">${esc(e.message)}</div>`; }
}

list.addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-act]');
  if (!btn) return;
  const cardEl = btn.closest('.order-card');
  const id = cardEl.dataset.id;
  if (btn.dataset.act === 'toggle') {
    const detail = cardEl.querySelector('.order-detail');
    if (!detail.classList.contains('hidden')) { detail.classList.add('hidden'); btn.textContent = 'View details'; return; }
    detail.classList.remove('hidden'); detail.innerHTML = '<div class="loading">Loading...</div>'; btn.textContent = 'Hide details';
    try { detail.innerHTML = orderDetailHtml((await api('/orders/' + id)).order); }
    catch (err) { detail.innerHTML = `<div class="alert alert-error">${esc(err.message)}</div>`; }
  } else if (btn.dataset.act === 'cancel') {
    if (!confirm('Cancel order #' + id + '? Items will be returned to stock.')) return;
    btn.disabled = true;
    try { await api('/orders/' + id + '/cancel', { method: 'POST' }); toast('Order cancelled', 'success'); load(); }
    catch (err) { toast(err.message, 'error'); btn.disabled = false; }
  }
});

requireAuth('customer').then((u) => { if (u) load(); });
