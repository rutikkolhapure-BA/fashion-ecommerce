const express = require('express');
const rateLimit = require('express-rate-limit');
const { sendOTPHandler, verifyOTPHandler, logout, getMe } = require('../controllers/customerAuthController');
const { authenticateCustomer } = require('../middleware/auth');

const router = express.Router();

const otpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5,
  message: { success: false, message: 'Too many OTP requests. Please try again after 15 minutes.' },
});

// Public routes
router.post('/send-otp', otpLimiter, sendOTPHandler);
router.post('/verify-otp', verifyOTPHandler);

// Protected routes
router.post('/logout', authenticateCustomer, logout);
router.get('/me', authenticateCustomer, getMe);

module.exports = router;
