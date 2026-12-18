/* Product detail page. */
const detail = document.getElementById('detail');
const id = Number(new URLSearchParams(location.search).get('id'));

async function init() {
  if (!id) { detail.innerHTML = '<div class="empty">Product not found.</div>'; return; }
  try {
    const { product: p } = await api('/products/' + id);
    document.title = p.name + ' - ShopEasy';
    const out = p.stock <= 0;
    const max = Math.min(p.stock, 10);
    detail.innerHTML = `<div class="detail">
      <div>${imgTag(p.image_url, p.name)}</div>
      <div>
        <span class="product-cat">${esc(p.category_name)}</span>
        <h1>${esc(p.name)}</h1>
        <p class="price">${formatPrice(p.price)}</p>
        <p>${out ? '<span class="tag tag-out">Out of stock</span>' : p.stock < 5 ? `<span class="tag tag-low">Only ${p.stock} left</span>` : '<span class="tag tag-ok">In stock</span>'}</p>
        <p>${esc(p.description) || '<span class="muted">No description available.</span>'}</p>
        ${out ? '' : `<div class="field"><label for="qty">Quantity</label>
          <div class="qty"><button type="button" id="minus" aria-label="Decrease">&minus;</button>
          <input id="qty" type="number" min="1" max="${max}" value="1">
          <button type="button" id="plus" aria-label="Increase">+</button></div></div>`}
        <button class="btn" id="add" ${out ? 'disabled' : ''}>${out ? 'Out of stock' : 'Add to Cart'}</button>
      </div></div>`;
    if (out) return;
    const qty = document.getElementById('qty');
    const clamp = () => { qty.value = Math.min(Math.max(parseInt(qty.value, 10) || 1, 1), max); return Number(qty.value); };
    document.getElementById('minus').onclick = () => { qty.value = clamp() - 1; clamp(); };
    document.getElementById('plus').onclick = () => { qty.value = clamp() + 1; clamp(); };
    qty.onchange = clamp;
    document.getElementById('add').onclick = () => addToCart(p.id, clamp());
  } catch (e) {
    detail.innerHTML = `<div class="empty">${esc(e.status === 404 ? 'Product not found.' : e.message)}</div>`;
  }
}
init();
