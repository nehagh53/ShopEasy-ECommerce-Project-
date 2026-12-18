const router = require('express').Router();
const c = require('../controllers/productController');
const validate = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const adminOnly = require('../middleware/adminOnly');

const productRules = {
  name: { required: true, min: 2, max: 120, label: 'Name' },
  description: { max: 2000, label: 'Description' },
  price: { required: true, type: 'number', integer: true, min: 0, max: 100000000, label: 'Price (paise)' },
  stock: { required: true, type: 'number', integer: true, min: 0, max: 100000, label: 'Stock' },
  category_id: { required: true, type: 'number', integer: true, min: 1, label: 'Category' },
  image_url: { max: 500, pattern: /^(https?:\/\/|\/)\S+$/, message: 'Image URL must start with http://, https:// or /', label: 'Image URL' },
  is_active: { type: 'boolean', label: 'Active flag' },
};

router.get('/', c.list);
router.get('/:id', c.get);
router.post('/', authenticate, adminOnly, validate(productRules), c.create);
router.put('/:id', authenticate, adminOnly, validate(productRules), c.update);
router.delete('/:id', authenticate, adminOnly, c.remove);

module.exports = router;
