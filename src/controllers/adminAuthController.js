const jwt = require('jsonwebtoken');
const Admin = require('../models/Admin');

const signAdminToken = (adminId) => {
  return jwt.sign({ id: adminId, role: 'admin' }, process.env.ADMIN_JWT_SECRET, {
    expiresIn: process.env.ADMIN_JWT_EXPIRES_IN || '1d',
  });
};

// POST /api/admin/auth/login
const login = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ success: false, message: 'Email and password are required.' });
  }

  try {
    const admin = await Admin.findOne({ email: email.toLowerCase() }).select('+password');

    if (!admin || !admin.isActive) {
      return res.status(401).json({ success: false, message: 'Invalid credentials.' });
    }

    const passwordMatch = await admin.comparePassword(password);
    if (!passwordMatch) {
      return res.status(401).json({ success: false, message: 'Invalid credentials.' });
    }

    await Admin.findByIdAndUpdate(admin._id, { lastLogin: new Date() });

    const token = signAdminToken(admin._id);

    return res.json({
      success: true,
      message: 'Admin login successful.',
      token,
      admin: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
      },
    });
  } catch (error) {
    console.error('Admin login error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  }
};

// POST /api/admin/auth/logout
const logout = (req, res) => {
  return res.json({ success: true, message: 'Admin logged out successfully.' });
};

// GET /api/admin/auth/me
const getMe = (req, res) => {
  return res.json({ success: true, admin: req.admin });
};

module.exports = { login, logout, getMe };
