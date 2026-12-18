const db = require('../db');
const HttpError = require('../utils/httpError');
const { paginate, pageMeta } = require('../utils/paginate');
const { restoreStock, loadOrder } = require('./orderController');

const STATUSES = ['Placed', 'Shipped', 'Delivered', 'Cancelled'];
// ADM-5: allowed status transitions. Delivered and Cancelled are final.
const TRANSITIONS = {
  Placed: ['Shipped', 'Cancelled'],
  Shipped: ['Delivered', 'Cancelled'],
  Delivered: [],
  Cancelled: [],
};

// GET /api/admin/orders?status=&page=&limit=
exports.listOrders = (req, res) => {
  const { page, limit, offset } = paginate(req.query, 10);
  const where = STATUSES.includes(req.query.status) ? 'WHERE o.status = ?' : '';
  const params = where ? [req.query.status] : [];
  const total = db.prepare(`SELECT COUNT(*) AS c FROM orders o ${where}`).get(...params).c;
  const orders = db.prepare(
    `SELECT o.id, o.user_id, o.total_amount, o.status, o.created_at, u.name AS customer_name, u.email AS customer_email
       FROM orders o JOIN users u ON u.id = o.user_id
       ${where} ORDER BY o.created_at DESC, o.id DESC LIMIT ? OFFSET ?`
  ).all(...params, limit, offset);
  res.json({ orders: orders.map((o) => ({ ...o, next_statuses: TRANSITIONS[o.status] })), ...pageMeta(page, limit, total) });
};

// PATCH /api/admin/orders/:id/status   { status }
exports.updateStatus = db.transaction((req, res) => {
  const order = db.prepare('SELECT id, status FROM orders WHERE id = ?').get(req.params.id);
  if (!order) throw new HttpError(404, 'Order not found');
  const next = req.body.status;
  if (!TRANSITIONS[order.status].includes(next)) {
    throw new HttpError(400, `Cannot change status from ${order.status} to ${next}`);
  }
  db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(next, order.id);
  if (next === 'Cancelled') restoreStock(order.id);
  const updated = loadOrder(order.id);
  res.json({ message: `Order marked as ${next}`, order: { ...updated, next_statuses: TRANSITIONS[next] } });
});

// GET /api/admin/stats
exports.stats = (req, res) => {
  const one = (sql) => db.prepare(sql).get().c;
  const byStatus = {};
  for (const s of STATUSES) byStatus[s] = 0;
  for (const r of db.prepare('SELECT status, COUNT(*) AS c FROM orders GROUP BY status').all()) byStatus[r.status] = r.c;

  res.json({
    totalProducts: one('SELECT COUNT(*) AS c FROM products WHERE is_active = 1'),
    totalOrders: one('SELECT COUNT(*) AS c FROM orders'),
    totalCustomers: one("SELECT COUNT(*) AS c FROM users WHERE role = 'customer'"),
    // Cancelled orders are not real sales
    totalSales: one("SELECT COALESCE(SUM(total_amount), 0) AS c FROM orders WHERE status != 'Cancelled'"),
    lowStockCount: one('SELECT COUNT(*) AS c FROM products WHERE is_active = 1 AND stock < 5'),
    ordersByStatus: byStatus,
  });
};
