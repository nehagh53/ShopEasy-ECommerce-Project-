const db = require('../db');
const HttpError = require('../utils/httpError');

// GET /api/categories
exports.list = (req, res) => {
  const categories = db.prepare(
    `SELECT c.id, c.name, COUNT(p.id) AS product_count
       FROM categories c LEFT JOIN products p ON p.category_id = c.id AND p.is_active = 1
      GROUP BY c.id ORDER BY c.name`
  ).all();
  res.json({ categories });
};

const nameTaken = (name, exceptId = 0) =>
  db.prepare('SELECT 1 FROM categories WHERE name = ? AND id != ?').get(name, exceptId);

// POST /api/categories
exports.create = (req, res) => {
  if (nameTaken(req.body.name)) throw new HttpError(400, 'Category already exists');
  const info = db.prepare('INSERT INTO categories (name) VALUES (?)').run(req.body.name);
  res.status(201).json({ category: { id: Number(info.lastInsertRowid), name: req.body.name } });
};

// PUT /api/categories/:id
exports.update = (req, res) => {
  const id = Number(req.params.id);
  if (!db.prepare('SELECT 1 FROM categories WHERE id = ?').get(id)) throw new HttpError(404, 'Category not found');
  if (nameTaken(req.body.name, id)) throw new HttpError(400, 'Category already exists');
  db.prepare('UPDATE categories SET name = ? WHERE id = ?').run(req.body.name, id);
  res.json({ category: { id, name: req.body.name } });
};

// DELETE /api/categories/:id  (blocked while any product - even inactive - still uses it)
exports.remove = (req, res) => {
  const id = Number(req.params.id);
  if (!db.prepare('SELECT 1 FROM categories WHERE id = ?').get(id)) throw new HttpError(404, 'Category not found');
  const used = db.prepare('SELECT COUNT(*) AS c FROM products WHERE category_id = ?').get(id).c;
  if (used > 0) throw new HttpError(400, `Cannot delete: ${used} product(s) still use this category`);
  db.prepare('DELETE FROM categories WHERE id = ?').run(id);
  res.json({ message: 'Category deleted' });
};
