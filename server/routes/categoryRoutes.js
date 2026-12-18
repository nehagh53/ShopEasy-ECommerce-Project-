const router = require('express').Router();
const c = require('../controllers/categoryController');
const validate = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const adminOnly = require('../middleware/adminOnly');

const rules = { name: { required: true, min: 2, max: 50, label: 'Category name' } };

router.get('/', c.list);
router.post('/', authenticate, adminOnly, validate(rules), c.create);
router.put('/:id', authenticate, adminOnly, validate(rules), c.update);
router.delete('/:id', authenticate, adminOnly, c.remove);

module.exports = router;
