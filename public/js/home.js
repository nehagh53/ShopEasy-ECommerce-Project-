/* Home page: product grid with search, category filter, sort and pagination. State lives in the URL. */
const grid = document.getElementById('grid');
const statusEl = document.getElementById('status');
const searchInput = document.getElementById('search');
const categorySel = document.getElementById('category');
const sortSel = document.getElementById('sort');

const state = (() => {
  const p = new URLSearchParams(location.search);
  return { search: p.get('search') || '', category: p.get('category') || '', sort: p.get('sort') || 'newest', page: Number(p.get('page')) || 1 };
})();

function syncUrl() {
  const p = new URLSearchParams();
  if (state.search) p.set('search', state.search);
  if (state.category) p.set('category', state.category);
  if (state.sort !== 'newest') p.set('sort', state.sort);
  if (state.page > 1) p.set('page', state.page);
  history.replaceState(null, '', location.pathname + (p.toString() ? '?' + p : ''));
}

function card(p) {
  const out = p.stock <= 0;
  const low = !out && p.stock < 5;
  return `<article class="product-card">
    <a href="/product.html?id=${p.id}">${imgTag(p.image_url, p.name)}</a>
    <div class="product-body">
      <span class="product-cat">${esc(p.category_name)}</span>
      <a class="product-name" href="/product.html?id=${p.id}">${esc(p.name)}</a>
      <span class="price">${formatPrice(p.price)}</span>
      ${out ? '<span class="tag tag-out">Out of stock</span>' : low ? `<span class="tag tag-low">Only ${p.stock} left</span>` : '<span class="tag tag-ok">In stock</span>'}
      <button class="btn" data-add="${p.id}" ${out ? 'disabled' : ''}>${out ? 'Out of stock' : 'Add to Cart'}</button>
    </div></article>`;
}

async function load() {
  statusEl.textContent = 'Loading products...';
  statusEl.classList.remove('hidden');
  grid.innerHTML = '';
  const q = new URLSearchParams({ page: state.page, limit: 8, sort: state.sort });
  if (state.search) q.set('search', state.search);
  if (state.category) q.set('category', state.category);
  try {
    const data = await api('/products?' + q);
    if (data.products.length === 0) {
      statusEl.className = 'empty';
      statusEl.textContent = 'No products found. Try a different search or category.';
    } else {
      statusEl.classList.add('hidden');
      grid.innerHTML = data.products.map(card).join('');
    }
    renderPagination(document.getElementById('pagination'), data.page, data.totalPages, (p) => {
      state.page = p; syncUrl(); load(); window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  } catch (e) {
    statusEl.className = 'alert alert-error';
    statusEl.textContent = e.message;
  }
}

async function init() {
  searchInput.value = state.search;
  sortSel.value = state.sort;
  try {
    const { categories } = await api('/categories');
    categorySel.insertAdjacentHTML('beforeend', categories.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join(''));
    categorySel.value = state.category;
  } catch (e) { /* the grid will show its own error */ }
  load();
}

document.getElementById('search-form').addEventListener('submit', (e) => {
  e.preventDefault();
  state.search = searchInput.value.trim(); state.page = 1; syncUrl(); load();
});
categorySel.addEventListener('change', () => { state.category = categorySel.value; state.page = 1; syncUrl(); load(); });
sortSel.addEventListener('change', () => { state.sort = sortSel.value; state.page = 1; syncUrl(); load(); });
grid.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-add]');
  if (btn) addToCart(Number(btn.dataset.add), 1);
});
init();
