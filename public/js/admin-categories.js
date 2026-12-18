/* Admin categories: add, rename, delete (blocked while products use it). */
const rows = document.getElementById('rows');

async function load() {
  try {
    const { categories } = await api('/categories');
    rows.innerHTML = categories.length ? categories.map((c) => `<tr data-id="${c.id}" data-name="${esc(c.name)}">
      <td>${esc(c.name)}</td><td>${c.product_count}</td>
      <td><div class="actions"><button class="btn btn-outline btn-sm" data-act="rename">Rename</button>
      <button class="btn btn-danger btn-sm" data-act="delete">Delete</button></div></td></tr>`).join('')
      : '<tr><td colspan="3" class="empty">No categories yet.</td></tr>';
  } catch (e) { rows.innerHTML = `<tr><td colspan="3"><div class="alert alert-error">${esc(e.message)}</div></td></tr>`; }
}

document.getElementById('add-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const input = document.getElementById('new-name');
  const name = input.value.trim();
  if (name.length < 2) { toast('Category name must be at least 2 characters', 'error'); return; }
  try { await api('/categories', { method: 'POST', body: { name } }); input.value = ''; toast('Category added', 'success'); load(); }
  catch (err) { toast(err.message, 'error'); }
});

rows.addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-act]');
  if (!btn) return;
  const tr = btn.closest('tr');
  const id = tr.dataset.id;
  try {
    if (btn.dataset.act === 'rename') {
      const name = (prompt('New category name:', tr.dataset.name) || '').trim();
      if (!name || name === tr.dataset.name) return;
      await api('/categories/' + id, { method: 'PUT', body: { name } });
      toast('Category renamed', 'success');
    } else {
      if (!confirm('Delete category "' + tr.dataset.name + '"?')) return;
      await api('/categories/' + id, { method: 'DELETE' });
      toast('Category deleted', 'success');
    }
    load();
  } catch (err) { toast(err.message, 'error'); }
});

(async () => { if (await requireAuth('admin')) load(); })();
