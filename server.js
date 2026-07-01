require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const connectDB = require('./src/config/db');

const customerAuthRoutes = require('./src/routes/customerAuth');
const adminAuthRoutes = require('./src/routes/adminAuth');
const { customerRouter: productRoutes, adminRouter: adminProductRoutes } = require('./src/routes/products');

const app = express();

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
if (process.env.NODE_ENV !== 'test') app.use(morgan('dev'));

// ─── Routes ───────────────────────────────────────────────────────────────────

// Customer auth  — /api/auth/send-otp, /api/auth/verify-otp, /api/auth/logout
app.use('/api/auth', customerAuthRoutes);

// Customer product browsing (login required) — /api/products
app.use('/api/products', productRoutes);

// Admin auth  — /api/admin/auth/login, /api/admin/auth/logout
app.use('/api/admin/auth', adminAuthRoutes);

// Admin product management — /api/admin/products (CRUD)
app.use('/api/admin/products', adminProductRoutes);

// Health check
app.get('/api/health', (req, res) => res.json({ status: 'ok', timestamp: new Date() }));

// 404 handler
app.use((req, res) => res.status(404).json({ success: false, message: 'Route not found.' }));

// Global error handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ success: false, message: err.message || 'Internal server error.' });
});

// ─── Start ────────────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
});

module.exports = app;
