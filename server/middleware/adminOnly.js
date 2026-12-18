// Use after authenticate(): customers get 403 on admin-only APIs.
const { requireRole } = require('./auth');
module.exports = requireRole('admin');
