const db = require('../db');
const HttpError = require('../utils/httpError');
const { paginate, pageMeta } = require('../utils/paginate');

// Put the quantities of an order back into stock (used by every cancellation path).
function restoreStock(orderId) {
  const items = db.prepare('SELECT product_id, quantity FROM order_items WHERE order_id = ?').all(orderId);
  const restore = db.prepare('UPDATE products SET stock = stock + ? WHERE id = ?');
  for (const it of items) restore.run(it.quantity, it.product_id);
}

// ORD-3: order + order items + stock reduction + cart cleanup all happen in ONE transaction.
// Any thrown error rolls everything back.
const placeOrderTx = db.transaction((userId, ship) => {
  const items = db.prepare(
    `SELECT p.id AS product_id, p.name, p.price, p.stock, p.is_active, ci.quantity
       FROM cart_items ci JOIN products p ON p.id = ci.product_id
      WHERE ci.user_id = ?`
  ).all(userId);
  if (items.length === 0) throw new HttpError(400, 'Your cart is empty');

  let total = 0;
  for (const it of items) {
    if (!it.is_active) throw new HttpError(400, `"${it.name}" is no longer available. Please remove it from your cart.`);
    if (it.quantity > it.stock) throw new HttpError(400, `Only ${it.stock} unit(s) of "${it.name}" left in stock`);
    total += it.price * it.quantity;
  }

  const info = db.prepare(
    `INSERT INTO orders (user_id, total_amount, status, shipping_name, shipping_phone, shipping_address,
                         shipping_city, shipping_pincode, payment_method)
     VALUES (?, ?, 'Placed', ?, ?, ?, ?, ?, 'COD')`
  ).run(userId, total, ship.name, ship.phone, ship.address, ship.city, ship.pincode);
  const orderId = Number(info.lastInsertRowid);

  const addItem = db.prepare('INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES (?, ?, ?, ?)');
  const reduce = db.prepare('UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?');
  for (const it of items) {
    addItem.run(orderId, it.product_id, it.quantity, it.price); // price frozen at order time
    if (reduce.run(it.quantity, it.product_id, it.quantity).changes === 0) {
      throw new HttpError(400, `"${it.name}" just went out of stock`);
    }
  }
  db.prepare('DELETE FROM cart_items WHERE user_id = ?').run(userId);
  return orderId;
});

function loadOrder(orderId) {
  const order = db.prepare(
    `SELECT o.*, u.name AS customer_name, u.email AS customer_email
       FROM orders o JOIN users u ON u.id = o.user_id WHERE o.id = ?`
  ).get(orderId);
  if (!order) return null;
  order.items = db.prepare(
    `SELECT oi.id, oi.product_id, oi.quantity, oi.unit_price, oi.quantity * oi.unit_price AS line_total,
            p.name, p.image_url
       FROM order_items oi JOIN products p ON p.id = oi.product_id
      WHERE oi.order_id = ? ORDER BY oi.id`
  ).all(orderId);
  return order;
}

// POST /api/orders
exports.place = (req, res) => {
  const orderId = placeOrderTx(req.user.id, req.body);
  res.status(201).json({ message: 'Order placed successfully', order: loadOrder(orderId) });
};

// GET /api/orders  (my orders)
exports.listMine = (req, res) => {
  const { page, limit, offset } = paginate(req.query, 10);
  const total = db.prepare('SELECT COUNT(*) AS c FROM orders WHERE user_id = ?').get(req.user.id).c;
  const orders = db.prepare(
    `SELECT o.*, (SELECT COALESCE(SUM(quantity), 0) FROM order_items WHERE order_id = o.id) AS item_count
       FROM orders o WHERE o.user_id = ? ORDER BY o.created_at DESC, o.id DESC LIMIT ? OFFSET ?`
  ).all(req.user.id, limit, offset);
  res.json({ orders, ...pageMeta(page, limit, total) });
};

// GET /api/orders/:id  (owner or admin). Other people's orders look like "not found".
exports.get = (req, res) => {
  const order = loadOrder(req.params.id);
  if (!order || (req.user.role !== 'admin' && order.user_id !== req.user.id)) {
    throw new HttpError(404, 'Order not found');
  }
  res.json({ order });
};

// POST /api/orders/:id/cancel  (customer, only while status is "Placed")
exports.cancel = db.transaction((req, res) => {
  const order = db.prepare('SELECT id, user_id, status FROM orders WHERE id = ?').get(req.params.id);
  if (!order || order.user_id !== req.user.id) throw new HttpError(404, 'Order not found');
  if (order.status !== 'Placed') throw new HttpError(400, 'Only orders with status "Placed" can be cancelled');
  db.prepare("UPDATE orders SET status = 'Cancelled' WHERE id = ?").run(order.id);
  restoreStock(order.id);
  res.json({ message: 'Order cancelled', order: loadOrder(order.id) });
});

exports.restoreStock = restoreStock;
exports.loadOrder = loadOrder;
