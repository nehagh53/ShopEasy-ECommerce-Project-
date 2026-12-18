const router = require('express').Router();
const c = require('../controllers/orderController');
const validate = require('../middleware/validate');
const { authenticate, requireRole } = require('../middleware/auth');

router.use(authenticate);

router.post('/', requireRole('customer'), validate({
  name: { required: true, min: 2, max: 60, label: 'Name' },
  phone: { required: true, pattern: /^[6-9]\d{9}$/, message: 'Phone must be a valid 10-digit mobile number', label: 'Phone' },
  address: { required: true, min: 5, max: 300, label: 'Address' },
  city: { required: true, min: 2, max: 60, label: 'City' },
  pincode: { required: true, pattern: /^\d{6}$/, message: 'PIN code must be exactly 6 digits', label: 'PIN code' },
}), c.place);
router.get('/', requireRole('customer'), c.listMine);
router.get('/:id', c.get); // customer (own) or admin
router.post('/:id/cancel', requireRole('customer'), c.cancel);

module.exports = router;
