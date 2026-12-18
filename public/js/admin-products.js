/* Admin products: list (incl. inactive), add / edit in a dialog, soft delete. Prices are entered in rupees, stored in paise. */
const rows = document.getElementById('rows');
const dlg = document.getElementById('dlg');
const form = document.getElementById('form');
const alertBox = document.getElementById('alert');
const el = (id) => document.getElementById(id);
let page = 1, search = '', editingId = null, categories = [], current = [];

function setErrors(errors) {
  document.querySelectorAll('.field-error').forEach((e) => { e.textContent = errors[e.dataset.for] || ''; });
  return Object.keys(errors).length === 0;
}

function row(p) {
  const low = p.is_active && p.stock < 5;
  return `<tr class="${low ? 'low-stock' : ''}" data-id="${p.id}">
    <td><div class="cell-product">${imgTag(p.image_url, p.name)}<strong>${esc(p.name)}</strong></div></td>
    <td>${esc(p.category_name)}</td>
    <td>${formatPrice(p.price)}</td>
    <td>${p.stock} ${low ? '<span class="tag tag-low">Low</span>' : ''}</td>
    <td>${p.is_active ? '<span class="tag tag-ok">Active</span>' : '<span class="tag tag-out">Inactive</span>'}</td>
    <td><div class="actions">
      <button class="btn btn-outline btn-sm" data-act="edit">Edit</button>
      ${p.is_active ? '<button class="btn btn-danger btn-sm" data-act="delete">Delete</button>' : ''}
    </div></td></tr>`;
}

async function load() {
  rows.innerHTML = '<tr><td colspan="6" class="loading">Loading...</td></tr>';
  const q = new URLSearchParams({ page, limit: 10, sort: 'newest' });
  if (search) q.set('search', search);
  try {
    const data = await api('/admin/products?' + q);
    current = data.products;
    rows.innerHTML = data.products.length ? data.products.map(row).join('') : '<tr><td colspan="6" class="empty">No products found.</td></tr>';
    renderPagination(el('pagination'), data.page, data.totalPages, (p) => { page = p; load(); });
  } catch (e) { rows.innerHTML = `<tr><td colspan="6"><div class="alert alert-error">${esc(e.message)}</div></td></tr>`; }
}

function openDialog(product) {
  editingId = product ? product.id : null;
  el('dlg-title').textContent = product ? 'Edit product' : 'Add product';
  hideAlert(alertBox); setErrors({});
  el('name').value = product ? product.name : '';
  el('description').value = product ? product.description : '';
  el('price').value = product ? (product.price / 100).toFixed(2) : '';
  el('stock').value = product ? product.stock : '';
  el('category').value = product ? product.category_id : (categories[0] ? categories[0].id : '');
  el('image').value = product && product.image_url ? product.image_url : '';
  el('active').checked = product ? !!product.is_active : true;
  dlg.showModal();
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  hideAlert(alertBox);
  const errors = {};
  const price = Number(el('price').value);
  const stock = Number(el('stock').value);
  const image = el('image').value.trim();
  if (el('name').value.trim().length < 2) errors.name = 'Name must be at least 2 characters';
  if (el('price').value === '' || !(price >= 0)) errors.price = 'Enter a valid price';
  if (el('stock').value === '' || !Number.isInteger(stock) || stock < 0) errors.stock = 'Stock must be a whole number (0 or more)';
  if (!el('category').value) errors.category = 'Create a category first';
  if (image && !/^(https?:\/\/|\/)\S+$/.test(image)) errors.image = 'Must start with http://, https:// or /';
  if (!setErrors(errors)) return;

  const body = {
    name: el('name').value.trim(), description: el('description').value.trim(),
    price: Math.round(price * 100), stock, category_id: Number(el('category').value),
    image_url: image, is_active: el('active').checked,
  };
  const btn = el('save'); btn.disabled = true;
  try {
    await api(editingId ? '/products/' + editingId : '/products', { method: editingId ? 'PUT' : 'POST', body });
    dlg.close(); toast(editingId ? 'Product updated' : 'Product added', 'success'); load();
  } catch (err) { showAlert(alertBox, err.message); }
  btn.disabled = false;
});

rows.addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-act]');
  if (!btn) return;
  const id = Number(btn.closest('tr').dataset.id);
  if (btn.dataset.act === 'edit') openDialog(current.find((p) => p.id === id));
  else if (confirm('Delete (deactivate) this product? It will disappear from the shop and from carts.')) {
    try { await api('/products/' + id, { method: 'DELETE' }); toast('Product deactivated', 'success'); load(); }
    catch (err) { toast(err.message, 'error'); }
  }
});

el('add-btn').onclick = () => openDialog(null);
el('dlg-close').onclick = () => dlg.close();
el('filters').addEventListener('submit', (e) => { e.preventDefault(); search = el('search').value.trim(); page = 1; load(); });

(async () => {
  if (!(await requireAuth('admin'))) return;
  try {
    categories = (await api('/categories')).categories;
    el('category').innerHTML = categories.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join('');
  } catch (e) { toast(e.message, 'error'); }
  load();
})();
