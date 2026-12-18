const router = require('express').Router();
const c = require('../controllers/authController');
const validate = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

router.post('/register', validate({
  name: { required: true, min: 2, max: 60, label: 'Name' },
  email: { required: true, max: 120, pattern: EMAIL, message: 'Enter a valid email address', label: 'Email' },
  password: { required: true, min: 6, max: 100, label: 'Password' },
}), c.register);

router.post('/login', validate({
  email: { required: true, pattern: EMAIL, message: 'Enter a valid email address', label: 'Email' },
  password: { required: true, label: 'Password' },
}), c.login);

router.get('/me', authenticate, c.me);

router.put('/me', authenticate, validate({
  name: { required: true, min: 2, max: 60, label: 'Name' },
  phone: { pattern: /^[6-9]\d{9}$/, message: 'Phone must be a valid 10-digit mobile number', label: 'Phone' },
  address: { max: 300, label: 'Address' },
}), c.updateProfile);

module.exports = router;
