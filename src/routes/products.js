const express = require('express');
const {
  listProducts,
  getProduct,
  adminListProducts,
  adminGetProduct,
  createProduct,
  updateProduct,
  toggleProductStatus,
  deleteProduct,
} = require('../controllers/productController');
const { authenticateCustomer, authenticateAdmin } = require('../middleware/auth');

// ─── Customer routes (require login) ─────────────────────────────────────────
const customerRouter = express.Router();

customerRouter.get('/', authenticateCustomer, listProducts);
customerRouter.get('/:slug', authenticateCustomer, getProduct);

// ─── Admin routes ─────────────────────────────────────────────────────────────
const adminRouter = express.Router();

adminRouter.use(authenticateAdmin);

adminRouter.get('/', adminListProducts);
adminRouter.get('/:id', adminGetProduct);
adminRouter.post('/', createProduct);
adminRouter.put('/:id', updateProduct);
adminRouter.patch('/:id/toggle-status', toggleProductStatus);
adminRouter.delete('/:id', deleteProduct);

module.exports = { customerRouter, adminRouter };
