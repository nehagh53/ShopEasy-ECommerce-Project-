require("dotenv").config();
const express = require("express");
const path = require("path");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("./db");

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || "development_only_change_this_secret";
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "..", "public")));

function makeToken(user) {
  return jwt.sign({ id: user.id, role: user.role, email: user.email }, JWT_SECRET, { expiresIn: "8h" });
}
function auth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) return res.status(401).json({ error: "Please log in first." });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ error: "Session expired. Please log in again." });
  }
}
function adminOnly(req, res, next) {
  if (req.user?.role !== "admin") return res.status(403).json({ error: "Admin access required." });
  next();
}
function customerOnly(req, res, next) {
  if (req.user?.role !== "customer") return res.status(403).json({ error: "Customer account required." });
  next();
}
function cleanText(value, max = 500) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}
function getCart(userId) {
  const items = db.prepare(`
    SELECT ci.id AS cart_item_id, ci.quantity, p.id AS product_id, p.name, p.price,
           p.stock, p.image_url, p.is_active, (ci.quantity * p.price) AS line_total
    FROM cart_items ci JOIN products p ON p.id = ci.product_id
    WHERE ci.user_id = ? ORDER BY ci.id DESC
  `).all(userId);
  return { items, total: items.reduce((sum, item) => sum + item.line_total, 0) };
}

app.get("/api/health", (req, res) => res.json({ status: "ok", app: "ShopEasy" }));

// Authentication
app.post("/api/auth/register", (req, res) => {
  const name = cleanText(req.body.name, 100);
  const email = cleanText(req.body.email, 160).toLowerCase();
  const password = typeof req.body.password === "string" ? req.body.password : "";
  if (!name || !email || !email.includes("@") || password.length < 6) {
    return res.status(400).json({ error: "Enter a name, valid email, and password with at least 6 characters." });
  }
  try {
    const info = db.prepare("INSERT INTO users (name,email,password_hash,role) VALUES (?,?,?, 'customer')")
      .run(name, email, bcrypt.hashSync(password, 10));
    const user = db.prepare("SELECT id,name,email,role FROM users WHERE id=?").get(info.lastInsertRowid);
    res.status(201).json({ message: "Registration successful.", token: makeToken(user), user });
  } catch (err) {
    if (String(err.message).includes("UNIQUE")) return res.status(409).json({ error: "This email is already registered." });
    res.status(500).json({ error: "Could not register user." });
  }
});
app.post("/api/auth/login", (req, res) => {
  const email = cleanText(req.body.email, 160).toLowerCase();
  const password = typeof req.body.password === "string" ? req.body.password : "";
  const user = db.prepare("SELECT * FROM users WHERE email=?").get(email);
  if (!user || !bcrypt.compareSync(password, user.password_hash)) return res.status(401).json({ error: "Incorrect email or password." });
  res.json({ message: "Login successful.", token: makeToken(user), user: { id: user.id, name: user.name, email: user.email, role: user.role } });
});
app.get("/api/auth/me", auth, (req, res) => {
  const user = db.prepare("SELECT id,name,email,role,phone,address FROM users WHERE id=?").get(req.user.id);
  if (!user) return res.status(404).json({ error: "User not found." });
  res.json({ user });
});
app.put("/api/auth/profile", auth, (req, res) => {
  const name = cleanText(req.body.name, 100);
  const phone = cleanText(req.body.phone, 30);
  const address = cleanText(req.body.address, 300);
  if (!name) return res.status(400).json({ error: "Name is required." });
  db.prepare("UPDATE users SET name=?,phone=?,address=? WHERE id=?").run(name, phone, address, req.user.id);
  res.json({ message: "Profile updated." });
});

// Categories
app.get("/api/categories", (req, res) => {
  res.json({ categories: db.prepare("SELECT id,name FROM categories ORDER BY name").all() });
});
app.post("/api/categories", auth, adminOnly, (req, res) => {
  const name = cleanText(req.body.name, 80);
  if (!name) return res.status(400).json({ error: "Category name is required." });
  try {
    const result = db.prepare("INSERT INTO categories (name) VALUES (?)").run(name);
    res.status(201).json({ id: result.lastInsertRowid, name });
  } catch (e) { res.status(409).json({ error: "Category already exists." }); }
});
app.put("/api/categories/:id", auth, adminOnly, (req, res) => {
  const name = cleanText(req.body.name, 80);
  if (!name) return res.status(400).json({ error: "Category name is required." });
  try {
    const result = db.prepare("UPDATE categories SET name=? WHERE id=?").run(name, req.params.id);
    if (!result.changes) return res.status(404).json({ error: "Category not found." });
    res.json({ message: "Category updated." });
  } catch { res.status(409).json({ error: "Category name already exists." }); }
});
app.delete("/api/categories/:id", auth, adminOnly, (req, res) => {
  const result = db.prepare("DELETE FROM categories WHERE id=?").run(req.params.id);
  if (!result.changes) return res.status(404).json({ error: "Category not found." });
  res.json({ message: "Category deleted." });
});

// Products
app.get("/api/products", (req, res) => {
  const search = cleanText(req.query.search, 100);
  const category = Number(req.query.category) || 0;
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(24, Math.max(1, Number(req.query.limit) || 8));
  const sort = req.query.sort === "price_asc" ? "p.price ASC" : req.query.sort === "price_desc" ? "p.price DESC" : "p.id DESC";
  const where = ["p.is_active=1"];
  const params = [];
  if (search) { where.push("(p.name LIKE ? OR p.description LIKE ?)"); params.push(`%${search}%`, `%${search}%`); }
  if (category) { where.push("p.category_id=?"); params.push(category); }
  const clause = where.join(" AND ");
  const total = db.prepare(`SELECT COUNT(*) AS count FROM products p WHERE ${clause}`).get(...params).count;
  const products = db.prepare(`
    SELECT p.*, c.name AS category_name FROM products p
    LEFT JOIN categories c ON c.id=p.category_id
    WHERE ${clause} ORDER BY ${sort} LIMIT ? OFFSET ?
  `).all(...params, limit, (page - 1) * limit);
  res.json({ products, page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) });
});
app.get("/api/products/:id", (req, res) => {
  const product = db.prepare(`SELECT p.*,c.name AS category_name FROM products p LEFT JOIN categories c ON c.id=p.category_id WHERE p.id=? AND p.is_active=1`).get(req.params.id);
  if (!product) return res.status(404).json({ error: "Product not found." });
  res.json({ product });
});
app.post("/api/products", auth, adminOnly, (req, res) => {
  const { name, description = "", category_id = null, image_url = "" } = req.body;
  const cleanName = cleanText(name, 120);
  const price = Number(req.body.price), stock = Number(req.body.stock), cat = category_id ? Number(category_id) : null;
  if (!cleanName || !Number.isInteger(price) || price < 0 || !Number.isInteger(stock) || stock < 0) return res.status(400).json({ error: "Enter product name, non-negative whole-number price in rupees and stock." });
  const result = db.prepare("INSERT INTO products (name,description,category_id,price,stock,image_url) VALUES (?,?,?,?,?,?)")
    .run(cleanName, cleanText(description, 1000), cat, price, stock, cleanText(image_url, 500));
  res.status(201).json({ message: "Product created.", id: result.lastInsertRowid });
});
app.put("/api/products/:id", auth, adminOnly, (req, res) => {
  const name = cleanText(req.body.name, 120);
  const price = Number(req.body.price), stock = Number(req.body.stock);
  const category_id = req.body.category_id ? Number(req.body.category_id) : null;
  if (!name || !Number.isInteger(price) || price < 0 || !Number.isInteger(stock) || stock < 0) return res.status(400).json({ error: "Invalid product details." });
  const result = db.prepare(`UPDATE products SET name=?,description=?,category_id=?,price=?,stock=?,image_url=?,is_active=? WHERE id=?`)
    .run(name, cleanText(req.body.description, 1000), category_id, price, stock, cleanText(req.body.image_url, 500), req.body.is_active === 0 ? 0 : 1, req.params.id);
  if (!result.changes) return res.status(404).json({ error: "Product not found." });
  res.json({ message: "Product updated." });
});
app.delete("/api/products/:id", auth, adminOnly, (req, res) => {
  const result = db.prepare("UPDATE products SET is_active=0 WHERE id=?").run(req.params.id);
  if (!result.changes) return res.status(404).json({ error: "Product not found." });
  res.json({ message: "Product deactivated." });
});

// Cart
app.get("/api/cart", auth, customerOnly, (req, res) => res.json(getCart(req.user.id)));
app.post("/api/cart", auth, customerOnly, (req, res) => {
  const productId = Number(req.body.productId), quantity = Number(req.body.quantity || 1);
  if (!Number.isInteger(productId) || !Number.isInteger(quantity) || quantity < 1) return res.status(400).json({ error: "Invalid product or quantity." });
  const product = db.prepare("SELECT id,stock,is_active FROM products WHERE id=?").get(productId);
  if (!product || !product.is_active) return res.status(404).json({ error: "Product not found." });
  if (product.stock < quantity) return res.status(400).json({ error: "Not enough stock available." });
  const existing = db.prepare("SELECT id,quantity FROM cart_items WHERE user_id=? AND product_id=?").get(req.user.id, productId);
  const newQuantity = (existing?.quantity || 0) + quantity;
  if (newQuantity > product.stock) return res.status(400).json({ error: "Quantity exceeds available stock." });
  if (existing) db.prepare("UPDATE cart_items SET quantity=? WHERE id=?").run(newQuantity, existing.id);
  else db.prepare("INSERT INTO cart_items (user_id,product_id,quantity) VALUES (?,?,?)").run(req.user.id, productId, quantity);
  res.status(201).json({ message: "Added to cart.", ...getCart(req.user.id) });
});
app.put("/api/cart/:itemId", auth, customerOnly, (req, res) => {
  const quantity = Number(req.body.quantity);
  const item = db.prepare(`SELECT ci.id,ci.product_id,p.stock FROM cart_items ci JOIN products p ON p.id=ci.product_id WHERE ci.id=? AND ci.user_id=?`).get(req.params.itemId, req.user.id);
  if (!item) return res.status(404).json({ error: "Cart item not found." });
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > item.stock) return res.status(400).json({ error: "Quantity must be between 1 and available stock." });
  db.prepare("UPDATE cart_items SET quantity=? WHERE id=?").run(quantity, item.id);
  res.json({ message: "Cart updated.", ...getCart(req.user.id) });
});
app.delete("/api/cart/:itemId", auth, customerOnly, (req, res) => {
  const result = db.prepare("DELETE FROM cart_items WHERE id=? AND user_id=?").run(req.params.itemId, req.user.id);
  if (!result.changes) return res.status(404).json({ error: "Cart item not found." });
  res.json({ message: "Item removed.", ...getCart(req.user.id) });
});

// Orders / checkout
app.post("/api/orders", auth, customerOnly, (req, res) => {
  const shipping_name = cleanText(req.body.shipping_name, 100);
  const shipping_phone = cleanText(req.body.shipping_phone, 20);
  const shipping_address = cleanText(req.body.shipping_address, 300);
  const city = cleanText(req.body.city, 100);
  const pin_code = cleanText(req.body.pin_code, 10);
  if (!shipping_name || !/^[0-9+\-\s]{10,15}$/.test(shipping_phone) || !shipping_address || !city || !/^\d{6}$/.test(pin_code)) {
    return res.status(400).json({ error: "Enter valid shipping details. PIN code must be 6 digits and phone number must be valid." });
  }
  const items = db.prepare(`SELECT ci.product_id,ci.quantity,p.name,p.price,p.stock,p.is_active FROM cart_items ci JOIN products p ON p.id=ci.product_id WHERE ci.user_id=?`).all(req.user.id);
  if (!items.length) return res.status(400).json({ error: "Your cart is empty." });
  for (const item of items) {
    if (!item.is_active || item.quantity > item.stock) return res.status(400).json({ error: `${item.name} is unavailable or has insufficient stock. Please update your cart.` });
  }
  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const placeOrder = db.transaction(() => {
    const result = db.prepare(`INSERT INTO orders (user_id,total_amount,shipping_name,shipping_phone,shipping_address,city,pin_code,payment_method) VALUES (?,?,?,?,?,?,?,'Cash on Delivery')`)
      .run(req.user.id, total, shipping_name, shipping_phone, shipping_address, city, pin_code);
    const orderId = result.lastInsertRowid;
    const addItem = db.prepare("INSERT INTO order_items (order_id,product_id,product_name,quantity,unit_price) VALUES (?,?,?,?,?)");
    const reduceStock = db.prepare("UPDATE products SET stock=stock-? WHERE id=?");
    items.forEach(item => { addItem.run(orderId,item.product_id,item.name,item.quantity,item.price); reduceStock.run(item.quantity,item.product_id); });
    db.prepare("DELETE FROM cart_items WHERE user_id=?").run(req.user.id);
    return orderId;
  });
  const orderId = placeOrder();
  res.status(201).json({ message: "Order placed successfully.", orderId, total });
});
app.get("/api/orders", auth, customerOnly, (req, res) => {
  const orders = db.prepare("SELECT * FROM orders WHERE user_id=? ORDER BY id DESC").all(req.user.id);
  res.json({ orders });
});
app.get("/api/orders/:id", auth, (req, res) => {
  const order = db.prepare("SELECT o.*,u.name AS customer_name FROM orders o JOIN users u ON u.id=o.user_id WHERE o.id=?").get(req.params.id);
  if (!order) return res.status(404).json({ error: "Order not found." });
  if (req.user.role !== "admin" && order.user_id !== req.user.id) return res.status(403).json({ error: "You cannot view this order." });
  const items = db.prepare("SELECT product_name,quantity,unit_price,quantity*unit_price AS line_total FROM order_items WHERE order_id=?").all(order.id);
  res.json({ order, items });
});
app.post("/api/orders/:id/cancel", auth, customerOnly, (req, res) => {
  const order = db.prepare("SELECT * FROM orders WHERE id=? AND user_id=?").get(req.params.id, req.user.id);
  if (!order) return res.status(404).json({ error: "Order not found." });
  if (order.status !== "Placed") return res.status(400).json({ error: "Only orders with status Placed can be cancelled." });
  const items = db.prepare("SELECT product_id,quantity FROM order_items WHERE order_id=?").all(order.id);
  const cancel = db.transaction(() => {
    db.prepare("UPDATE orders SET status='Cancelled' WHERE id=?").run(order.id);
    items.forEach(item => { if (item.product_id) db.prepare("UPDATE products SET stock=stock+? WHERE id=?").run(item.quantity,item.product_id); });
  });
  cancel();
  res.json({ message: "Order cancelled and stock restored." });
});

// Admin
app.get("/api/admin/stats", auth, adminOnly, (req, res) => {
  const products = db.prepare("SELECT COUNT(*) AS count FROM products WHERE is_active=1").get().count;
  const orders = db.prepare("SELECT COUNT(*) AS count FROM orders").get().count;
  const customers = db.prepare("SELECT COUNT(*) AS count FROM users WHERE role='customer'").get().count;
  const sales = db.prepare("SELECT COALESCE(SUM(total_amount),0) AS total FROM orders WHERE status!='Cancelled'").get().total;
  res.json({ products, orders, customers, sales });
});
app.get("/api/admin/products", auth, adminOnly, (req, res) => {
  res.json({ products: db.prepare("SELECT p.*,c.name AS category_name FROM products p LEFT JOIN categories c ON c.id=p.category_id ORDER BY p.id DESC").all() });
});
app.get("/api/admin/orders", auth, adminOnly, (req, res) => {
  res.json({ orders: db.prepare("SELECT o.*,u.name AS customer_name,u.email FROM orders o JOIN users u ON u.id=o.user_id ORDER BY o.id DESC").all() });
});
app.patch("/api/admin/orders/:id/status", auth, adminOnly, (req, res) => {
  const status = cleanText(req.body.status, 30);
  if (!["Placed","Shipped","Delivered","Cancelled"].includes(status)) return res.status(400).json({ error: "Invalid order status." });
  const order = db.prepare("SELECT * FROM orders WHERE id=?").get(req.params.id);
  if (!order) return res.status(404).json({ error: "Order not found." });
  if (order.status === "Cancelled" && status !== "Cancelled") return res.status(400).json({ error: "Cancelled orders cannot be reopened." });
  if (status === "Cancelled" && order.status !== "Cancelled") {
    const items = db.prepare("SELECT product_id,quantity FROM order_items WHERE order_id=?").all(order.id);
    const cancel = db.transaction(() => {
      db.prepare("UPDATE orders SET status='Cancelled' WHERE id=?").run(order.id);
      items.forEach(item => { if (item.product_id) db.prepare("UPDATE products SET stock=stock+? WHERE id=?").run(item.quantity,item.product_id); });
    });
    cancel();
  } else {
    db.prepare("UPDATE orders SET status=? WHERE id=?").run(status, order.id);
  }
  res.json({ message: "Order status updated." });
});

// Friendly fallback
app.get("*", (req, res) => res.sendFile(path.join(__dirname, "..", "public", "index.html")));
app.listen(PORT, () => console.log(`ShopEasy is running at http://localhost:${PORT}`));
