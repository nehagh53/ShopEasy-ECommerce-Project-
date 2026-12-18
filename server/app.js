// ShopEasy - Express application entry point.
const path = require('path');
const express = require('express');
const config = require('./config');
require('./db'); // opens the database, creates tables, seeds data

const app = express();

app.disable('x-powered-by');
app.use(express.json({ limit: '100kb' }));

// REST API
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/products', require('./routes/productRoutes'));
app.use('/api/categories', require('./routes/categoryRoutes'));
app.use('/api/cart', require('./routes/cartRoutes'));
app.use('/api/orders', require('./routes/orderRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));

// Unknown API route -> JSON 404
app.use('/api', (req, res) => res.status(404).json({ error: 'API endpoint not found' }));

// Frontend (static files)
app.use(express.static(path.join(__dirname, '..', 'public')));

// Global error handler: always answers with JSON
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON in request body' });
  if (err.status && err.status < 500) return res.status(err.status).json({ error: err.message, details: err.details });
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on the server' });
});

if (require.main === module) {
  app.listen(config.port, () => console.log(`ShopEasy running at http://localhost:${config.port}`));
}

module.exports = app;
