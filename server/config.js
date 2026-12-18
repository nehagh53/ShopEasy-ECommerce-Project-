// Loads environment variables once and exposes a typed config object.
const path = require('path');
const crypto = require('crypto');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

let jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret || jwtSecret.startsWith('change-me')) {
  // Never ship a hard-coded secret: fall back to a random one (tokens reset on restart).
  jwtSecret = crypto.randomBytes(48).toString('hex');
  console.warn('[config] JWT_SECRET not set - using a temporary random secret. Set it in .env');
}

module.exports = {
  port: Number(process.env.PORT) || 3000,
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  dbPath: process.env.DB_PATH
    ? path.resolve(process.env.DB_PATH)
    : path.join(__dirname, 'shopeasy.db'),
  admin: {
    name: process.env.ADMIN_NAME || 'Store Admin',
    email: (process.env.ADMIN_EMAIL || 'admin@shopeasy.com').toLowerCase(),
    password: process.env.ADMIN_PASSWORD || 'Admin@123',
  },
};
