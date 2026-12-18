// Verifies the Bearer JWT and loads the user from the DB (role is never trusted from the client).
const jwt = require('jsonwebtoken');
const config = require('../config');
const db = require('../db');

const findUser = db.prepare('SELECT id, name, email, role, phone, address FROM users WHERE id = ?');

function authenticate(req, res, next) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  try {
    const payload = jwt.verify(token, config.jwtSecret);
    const user = findUser.get(payload.id);
    if (!user) return res.status(401).json({ error: 'User no longer exists' });
    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

// Allow only the listed roles (use after authenticate). 403 otherwise.
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'You do not have permission to perform this action' });
    }
    next();
  };
}

function signToken(user) {
  return jwt.sign({ id: user.id }, config.jwtSecret, { expiresIn: config.jwtExpiresIn });
}

module.exports = { authenticate, requireRole, signToken };
