const db = require('../db');
const HttpError = require('../utils/httpError');
const { paginate, pageMeta } = require('../utils/paginate');

const SORTS = {
  price_asc: 'p.price ASC, p.id ASC',
  price_desc: 'p.price DESC, p.id ASC',
  newest: 'p.created_at DESC, p.id DESC',
};

const escapeLike = (s) => s.replace(/[\\%_]/g, (c) => '\\' + c);

// Shared by the public list and the admin list (which also shows inactive products).
function queryProducts(query, includeInactive) {
  const { page, limit, offset } = paginate(query, 8);
  const where = [];
  const params = [];
  if (!includeInactive) where.push('p.is_active = 1');
  if (query.search && String(query.search).trim()) {
    where.push("p.name LIKE ? ESCAPE '\\'");
    params.push(`%${escapeLike(String(query.search).trim())}%`);
  }
  if (query.category) {
    where.push('p.category_id = ?');
    params.push(parseInt(query.category, 10) || 0);
  }
  const whereSql = where.length ? 'WHERE ' + where.join(' AND ') : '';
  const orderSql = SORTS[query.sort] || SORTS.newest;

  const total = db.prepare(`SELECT COUNT(*) AS c FROM products p ${whereSql}`).get(...params).c;
  const products = db.prepare(
    `SELECT p.*, c.name AS category_name
       FROM products p JOIN categories c ON c.id = p.category_id
       ${whereSql} ORDER BY ${orderSql} LIMIT ? OFFSET ?`
  ).all(...params, limit, offset);

  return { products, ...pageMeta(page, limit, total) };
}

// GET /api/products
exports.list = (req, res) => res.json(queryProducts(req.query, false));

// GET /api/admin/products
exports.adminList = (req, res) => res.json(queryProducts(req.query, true));

// GET /api/products/:id
exports.get = (req, res) => {
  const product = db.prepare(
    `SELECT p.*, c.name AS category_name FROM products p
       JOIN categories c ON c.id = p.category_id
      WHERE p.id = ? AND p.is_active = 1`
  ).get(req.params.id);
  if (!product) throw new HttpError(404, 'Product not found');
  res.json({ product });
};

function assertCategory(id) {
  if (!db.prepare('SELECT 1 FROM categories WHERE id = ?').get(id)) {
    throw new HttpError(400, 'Selected category does not exist');
  }
}

// POST /api/products
exports.create = (req, res) => {
  const b = req.body;
  assertCategory(b.category_id);
  const info = db.prepare(
    `INSERT INTO products (category_id, name, description, price, stock, image_url, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(b.category_id, b.name, b.description || '', b.price, b.stock, b.image_url || null, b.is_active === false ? 0 : 1);
  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json({ product });
};

// PUT /api/products/:id
exports.update = (req, res) => {
  const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  if (!existing) throw new HttpError(404, 'Product not found');
  const b = req.body;
  assertCategory(b.category_id);
  const isActive = b.is_active === undefined ? existing.is_active : (b.is_active ? 1 : 0);
  db.prepare(
    `UPDATE products SET category_id = ?, name = ?, description = ?, price = ?, stock = ?, image_url = ?, is_active = ?
      WHERE id = ?`
  ).run(b.category_id, b.name, b.description || '', b.price, b.stock, b.image_url || null, isActive, existing.id);
  res.json({ product: db.prepare('SELECT * FROM products WHERE id = ?').get(existing.id) });
};

// DELETE /api/products/:id  -> soft delete (deactivate) so past orders keep their product reference
exports.remove = db.transaction((req, res) => {
  const existing = db.prepare('SELECT id FROM products WHERE id = ?').get(req.params.id);
  if (!existing) throw new HttpError(404, 'Product not found');
  db.prepare('UPDATE products SET is_active = 0 WHERE id = ?').run(existing.id);
  db.prepare('DELETE FROM cart_items WHERE product_id = ?').run(existing.id);
  res.json({ message: 'Product deactivated' });
});
