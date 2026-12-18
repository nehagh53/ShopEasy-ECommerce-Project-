const db = require('../db');
const HttpError = require('../utils/httpError');

function buildCart(userId) {
  const rows = db.prepare(
    `SELECT ci.id, ci.quantity, p.id AS product_id, p.name, p.price, p.stock, p.image_url, p.is_active
       FROM cart_items ci JOIN products p ON p.id = ci.product_id
      WHERE ci.user_id = ? ORDER BY ci.id`
  ).all(userId);
  const items = rows.map((r) => ({ ...r, line_total: r.price * r.quantity }));
  return {
    items,
    count: items.reduce((n, i) => n + i.quantity, 0),
    total: items.reduce((n, i) => n + i.line_total, 0),
  };
}

// GET /api/cart
exports.get = (req, res) => res.json(buildCart(req.user.id));

// POST /api/cart   { productId, quantity }
exports.add = (req, res) => {
  const { productId } = req.body;
  const quantity = req.body.quantity || 1;
  const product = db.prepare('SELECT id, name, stock FROM products WHERE id = ? AND is_active = 1').get(productId);
  if (!product) throw new HttpError(404, 'Product not found');
  if (product.stock <= 0) throw new HttpError(400, 'This product is out of stock'); // PRD-7

  const existing = db.prepare('SELECT quantity FROM cart_items WHERE user_id = ? AND product_id = ?')
    .get(req.user.id, product.id);
  const newQty = (existing ? existing.quantity : 0) + quantity;
  if (newQty > product.stock) {
    throw new HttpError(400, `Only ${product.stock} unit(s) available in stock`);
  }
  db.prepare(
    `INSERT INTO cart_items (user_id, product_id, quantity) VALUES (?, ?, ?)
     ON CONFLICT(user_id, product_id) DO UPDATE SET quantity = excluded.quantity`
  ).run(req.user.id, product.id, newQty);
  res.status(201).json(buildCart(req.user.id));
};

function ownItem(req) {
  const item = db.prepare(
    `SELECT ci.id, ci.quantity, p.stock, p.is_active FROM cart_items ci
       JOIN products p ON p.id = ci.product_id
      WHERE ci.id = ? AND ci.user_id = ?`
  ).get(req.params.itemId, req.user.id);
  if (!item) throw new HttpError(404, 'Cart item not found');
  return item;
}

// PUT /api/cart/:itemId   { quantity }
exports.update = (req, res) => {
  const item = ownItem(req);
  if (!item.is_active) throw new HttpError(400, 'This product is no longer available');
  if (req.body.quantity > item.stock) throw new HttpError(400, `Only ${item.stock} unit(s) available in stock`);
  db.prepare('UPDATE cart_items SET quantity = ? WHERE id = ?').run(req.body.quantity, item.id);
  res.json(buildCart(req.user.id));
};

// DELETE /api/cart/:itemId
exports.remove = (req, res) => {
  const item = ownItem(req);
  db.prepare('DELETE FROM cart_items WHERE id = ?').run(item.id);
  res.json(buildCart(req.user.id));
};
