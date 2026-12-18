/* Admin dashboard: stat cards. */
(async () => {
  if (!(await requireAuth('admin'))) return;
  try {
    const s = await api('/admin/stats');
    const card = (label, value, extra = '') => `<div class="stat"><div class="label">${label}</div><div class="value">${value}</div>${extra}</div>`;
    document.getElementById('stats').innerHTML =
      card('Total products', s.totalProducts, s.lowStockCount ? `<div class="small"><span class="tag tag-low">${s.lowStockCount} low on stock</span></div>` : '') +
      card('Total orders', s.totalOrders) +
      card('Total customers', s.totalCustomers) +
      card('Total sales', formatPrice(s.totalSales), '<div class="small muted">Excludes cancelled orders</div>');
    document.getElementById('by-status').innerHTML = Object.entries(s.ordersByStatus)
      .map(([k, v]) => `<span class="tag status-${esc(k)}">${esc(k)}: ${v}</span>`).join('');
  } catch (e) {
    document.getElementById('stats').innerHTML = `<div class="alert alert-error">${esc(e.message)}</div>`;
  }
})();
