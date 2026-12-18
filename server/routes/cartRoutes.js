const router = require('express').Router();
const c = require('../controllers/cartController');
const validate = require('../middleware/validate');
const { authenticate, requireRole } = require('../middleware/auth');

router.use(authenticate, requireRole('customer'));

router.get('/', c.get);
router.post('/', validate({
  productId: { required: true, type: 'number', integer: true, min: 1, label: 'Product' },
  quantity: { type: 'number', integer: true, min: 1, max: 99, label: 'Quantity' },
}), c.add);
router.put('/:itemId', validate({
  quantity: { required: true, type: 'number', integer: true, min: 1, max: 99, label: 'Quantity' },
}), c.update);
router.delete('/:itemId', c.remove);

module.exports = router;
