const bcrypt = require('bcryptjs');
const db = require('../db');
const HttpError = require('../utils/httpError');
const { signToken } = require('../middleware/auth');

const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email, role: u.role, phone: u.phone, address: u.address });

// POST /api/auth/register
exports.register = (req, res) => {
  const { name, password } = req.body;
  const email = req.body.email.toLowerCase();
  if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(email)) {
    throw new HttpError(400, 'An account with this email already exists');
  }
  const hash = bcrypt.hashSync(password, 10); // AUTH-2: never store plain text
  const info = db.prepare("INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'customer')")
    .run(name, email, hash);
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json({ token: signToken(user), user: publicUser(user) });
};

// POST /api/auth/login
exports.login = (req, res) => {
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(req.body.email.toLowerCase());
  // Same message for unknown email and wrong password (do not reveal which one failed).
  if (!user || !bcrypt.compareSync(req.body.password, user.password_hash)) {
    throw new HttpError(401, 'Invalid email or password');
  }
  res.json({ token: signToken(user), user: publicUser(user) });
};

// GET /api/auth/me
exports.me = (req, res) => res.json({ user: publicUser(req.user) });

// PUT /api/auth/me  (profile: name, phone, address)
exports.updateProfile = (req, res) => {
  const { name, phone, address } = req.body;
  db.prepare('UPDATE users SET name = ?, phone = ?, address = ? WHERE id = ?')
    .run(name, phone || null, address || null, req.user.id);
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  res.json({ user: publicUser(user) });
};
