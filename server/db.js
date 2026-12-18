// SQLite connection (better-sqlite3). Creates tables, seeds sample data and the admin user on first run.
const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const config = require('./config');

const db = new Database(config.dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8'));

// Seed sample categories/products only when the catalogue is empty.
if (db.prepare('SELECT COUNT(*) AS c FROM categories').get().c === 0) {
  db.exec(fs.readFileSync(path.join(__dirname, 'seed.sql'), 'utf8'));
  console.log('[db] Sample categories and products inserted');
}

// Create the admin account if no admin exists yet (password is hashed, never stored in SQL files).
if (!db.prepare("SELECT 1 FROM users WHERE role = 'admin'").get()) {
  const { name, email, password } = config.admin;
  db.prepare("INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'admin')")
    .run(name, email, bcrypt.hashSync(password, 10));
  console.log(`[db] Admin user created: ${email}`);
}

module.exports = db;
