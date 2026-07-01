const express = require('express');
const rateLimit = require('express-rate-limit');
const { login, logout, getMe } = require('../controllers/adminAuthController');
const { authenticateAdmin } = require('../middleware/auth');

const router = express.Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { success: false, message: 'Too many login attempts. Try again after 15 minutes.' },
});

router.post('/login', loginLimiter, login);
router.post('/logout', authenticateAdmin, logout);
router.get('/me', authenticateAdmin, getMe);

module.exports = router;
