/* Admin orders: list all orders, filter by status, update status, view details. */
const rows = document.getElementById('rows');
const dlg = document.getElementById('dlg');
let page = 1, status = '';

function row(o) {
  const options = o.next_statuses.length
    ? `<div class="actions"><select data-status aria-label="New status for order ${o.id}">
         <option value="">Change to...</option>${o.next_statuses.map((s) => `<option>${esc(s)}</option>`).join('')}</select>
       <button class="btn btn-sm" data-act="update">Update</button></div>`
    : '<span class="muted small">Final</span>';
  return `<tr data-id="${o.id}">
    <td>#${o.id}</td>
    <td>${esc(o.customer_name)}<div class="small muted">${esc(o.customer_email)}</div></td>
    <td>${esc(formatDate(o.created_at))}</td>
    <td>${formatPrice(o.total_amount)}</td>
    <td>${statusBadge(o.status)}</td>
    <td>${options}</td>
    <td><button class="btn btn-outline btn-sm" data-act="view">View</button></td></tr>`;
}

async function load() {
  rows.innerHTML = '<tr><td colspan="7" class="loading">Loading...</td></tr>';
  const q = new URLSearchParams({ page, limit: 10 });
  if (status) q.set('status', status);
  try {
    const data = await api('/admin/orders?' + q);
    rows.innerHTML = data.orders.length ? data.orders.map(row).join('') : '<tr><td colspan="7" class="empty">No orders found.</td></tr>';
    renderPagination(document.getElementById('pagination'), data.page, data.totalPages, (p) => { page = p; load(); });
  } catch (e) { rows.innerHTML = `<tr><td colspan="7"><div class="alert alert-error">${esc(e.message)}</div></td></tr>`; }
}

rows.addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-act]');
  if (!btn) return;
  const tr = btn.closest('tr');
  const id = tr.dataset.id;
  if (btn.dataset.act === 'view') {
    document.getElementById('dlg-title').textContent = 'Order #' + id;
    document.getElementById('dlg-body').innerHTML = '<div class="loading">Loading...</div>';
    dlg.showModal();
    try {
      const { order } = await api('/orders/' + id);
      document.getElementById('dlg-body').innerHTML =
        `<p>${statusBadge(order.status)} <span class="muted small">${esc(formatDate(order.created_at))}</span><br>
         <strong>${esc(order.customer_name)}</strong> <span class="muted small">(${esc(order.customer_email)})</span></p>` + orderDetailHtml(order);
    } catch (err) { document.getElementById('dlg-body').innerHTML = `<div class="alert alert-error">${esc(err.message)}</div>`; }
  } else if (btn.dataset.act === 'update') {
    const next = tr.querySelector('[data-status]').value;
    if (!next) { toast('Choose a new status first', 'error'); return; }
    if (next === 'Cancelled' && !confirm('Cancel this order? Stock will be restored.')) return;
    btn.disabled = true;
    try { await api('/admin/orders/' + id + '/status', { method: 'PATCH', body: { status: next } }); toast(`Order #${id} marked ${next}`, 'success'); load(); }
    catch (err) { toast(err.message, 'error'); btn.disabled = false; }
  }
});

document.getElementById('dlg-close').onclick = () => dlg.close();
document.getElementById('status-filter').onchange = (e) => { status = e.target.value; page = 1; load(); };
(async () => { if (await requireAuth('admin')) load(); })();
