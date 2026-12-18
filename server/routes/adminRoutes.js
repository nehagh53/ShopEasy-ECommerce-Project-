const router = require('express').Router();
const admin = require('../controllers/adminController');
const products = require('../controllers/productController');
const validate = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const adminOnly = require('../middleware/adminOnly');

router.use(authenticate, adminOnly);

router.get('/stats', admin.stats);
router.get('/products', products.adminList); // includes inactive products
router.get('/orders', admin.listOrders);
router.patch('/orders/:id/status', validate({
  status: { required: true, oneOf: ['Placed', 'Shipped', 'Delivered', 'Cancelled'], label: 'Status' },
}), admin.updateStatus);

module.exports = router;
