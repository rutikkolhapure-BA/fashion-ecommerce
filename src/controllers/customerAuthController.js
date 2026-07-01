const jwt = require('jsonwebtoken');
const Customer = require('../models/Customer');
const { sendOTP, verifyOTP } = require('../utils/otp');

const isEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
const isMobile = (value) => /^\+?[1-9]\d{7,14}$/.test(value);

const signToken = (customerId) => {
  return jwt.sign({ id: customerId, role: 'customer' }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

// POST /api/auth/send-otp
const sendOTPHandler = async (req, res) => {
  const { identifier } = req.body;

  if (!identifier) {
    return res.status(400).json({ success: false, message: 'Email or mobile number is required.' });
  }

  const type = isEmail(identifier) ? 'email' : isMobile(identifier) ? 'mobile' : null;
  if (!type) {
    return res.status(400).json({ success: false, message: 'Provide a valid email or mobile number.' });
  }

  try {
    // Auto-register customer on first login
    const field = type === 'email' ? { email: identifier } : { mobile: identifier };
    let customer = await Customer.findOne(field);
    if (!customer) {
      customer = await Customer.create(field);
    }

    if (!customer.isActive) {
      return res.status(403).json({ success: false, message: 'Your account has been deactivated.' });
    }

    // In production the OTP is sent via email/SMS; in dev we return it for testing
    const otp = await sendOTP(identifier, type);

    const response = { success: true, message: `OTP sent to your ${type}.` };
    if (process.env.NODE_ENV === 'development') {
      response._devOtp = otp; // remove this line before going live
    }

    return res.json(response);
  } catch (error) {
    console.error('sendOTP error:', error);
    return res.status(500).json({ success: false, message: error.message || 'Failed to send OTP.' });
  }
};

// POST /api/auth/verify-otp
const verifyOTPHandler = async (req, res) => {
  const { identifier, otp } = req.body;

  if (!identifier || !otp) {
    return res.status(400).json({ success: false, message: 'Identifier and OTP are required.' });
  }

  const type = isEmail(identifier) ? 'email' : isMobile(identifier) ? 'mobile' : null;
  if (!type) {
    return res.status(400).json({ success: false, message: 'Provide a valid email or mobile number.' });
  }

  try {
    await verifyOTP(identifier, type, otp);

    const field = type === 'email' ? { email: identifier } : { mobile: identifier };
    const customer = await Customer.findOneAndUpdate(
      field,
      { isVerified: true, lastLogin: new Date() },
      { new: true }
    );

    if (!customer) {
      return res.status(404).json({ success: false, message: 'Customer not found.' });
    }

    const token = signToken(customer._id);

    return res.json({
      success: true,
      message: 'Login successful.',
      token,
      customer: {
        id: customer._id,
        name: customer.name,
        email: customer.email,
        mobile: customer.mobile,
      },
    });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

// POST /api/auth/logout
const logout = (req, res) => {
  // JWT is stateless; client should discard the token.
  // For revocation, add the token to a Redis denylist in production.
  return res.json({ success: true, message: 'Logged out successfully.' });
};

// GET /api/auth/me
const getMe = async (req, res) => {
  return res.json({ success: true, customer: req.customer });
};

module.exports = { sendOTPHandler, verifyOTPHandler, logout, getMe };
