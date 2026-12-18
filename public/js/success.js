/* Order confirmation page. */
const box = document.getElementById('box');
(async () => {
  const user = await requireAuth('customer');
  if (!user) return;
  const id = Number(new URLSearchParams(location.search).get('id'));
  try {
    const { order } = await api('/orders/' + id);
    refreshCartBadge();
    box.innerHTML = `<div class="tick">&#10004;</div><h1>Thank you for your order!</h1>
      <p>Your order <strong>#${order.id}</strong> has been placed. Pay cash on delivery.</p>
      <div style="text-align:left;max-width:520px;margin:1rem auto">${orderDetailHtml(order)}</div>
      <p><a class="btn" href="/orders.html">View my orders</a> <a class="btn btn-outline" href="/index.html">Continue shopping</a></p>`;
  } catch (e) {
    box.innerHTML = `<div class="empty">${esc(e.status === 404 ? 'Order not found.' : e.message)}</div>`;
  }
})();
