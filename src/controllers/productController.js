const Product = require('../models/Product');

// ─── Helpers ────────────────────────────────────────────────────────────────

const buildFilter = (query, isAdmin = false) => {
  const filter = {};

  if (!isAdmin) filter.isActive = true; // customers only see active products

  if (query.category) filter.category = query.category;
  if (query.brand) filter.brand = new RegExp(query.brand, 'i');
  if (query.featured === 'true') filter.isFeatured = true;

  if (query.search) {
    filter.$text = { $search: query.search };
  }

  if (query.minPrice || query.maxPrice) {
    filter.basePrice = {};
    if (query.minPrice) filter.basePrice.$gte = parseFloat(query.minPrice);
    if (query.maxPrice) filter.basePrice.$lte = parseFloat(query.maxPrice);
  }

  return filter;
};

// ─── Customer-facing ─────────────────────────────────────────────────────────

// GET /api/products
const listProducts = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, parseInt(req.query.limit) || 12);
    const skip = (page - 1) * limit;

    const sortMap = {
      newest: { createdAt: -1 },
      oldest: { createdAt: 1 },
      price_asc: { basePrice: 1 },
      price_desc: { basePrice: -1 },
      name_asc: { name: 1 },
    };
    const sort = sortMap[req.query.sort] || { createdAt: -1 };

    const filter = buildFilter(req.query, false);

    const [products, total] = await Promise.all([
      Product.find(filter).sort(sort).skip(skip).limit(limit).select('-createdBy -updatedBy -__v'),
      Product.countDocuments(filter),
    ]);

    return res.json({
      success: true,
      data: products,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error('listProducts error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch products.' });
  }
};

// GET /api/products/:slug
const getProduct = async (req, res) => {
  try {
    const product = await Product.findOne({ slug: req.params.slug, isActive: true });
    if (!product) return res.status(404).json({ success: false, message: 'Product not found.' });
    return res.json({ success: true, data: product });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch product.' });
  }
};

// ─── Admin-facing ─────────────────────────────────────────────────────────────

// GET /api/admin/products
const adminListProducts = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, parseInt(req.query.limit) || 20);
    const skip = (page - 1) * limit;

    const filter = buildFilter(req.query, true);

    if (req.query.isActive !== undefined) {
      filter.isActive = req.query.isActive === 'true';
    }

    const [products, total] = await Promise.all([
      Product.find(filter)
        .sort({ updatedAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('createdBy', 'name email')
        .populate('updatedBy', 'name email'),
      Product.countDocuments(filter),
    ]);

    return res.json({
      success: true,
      data: products,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch products.' });
  }
};

// GET /api/admin/products/:id
const adminGetProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id)
      .populate('createdBy', 'name email')
      .populate('updatedBy', 'name email');
    if (!product) return res.status(404).json({ success: false, message: 'Product not found.' });
    return res.json({ success: true, data: product });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch product.' });
  }
};

// POST /api/admin/products
const createProduct = async (req, res) => {
  try {
    const productData = { ...req.body, createdBy: req.admin._id, updatedBy: req.admin._id };
    const product = await Product.create(productData);
    return res.status(201).json({ success: true, message: 'Product created.', data: product });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ success: false, message: 'A product with this slug already exists.' });
    }
    return res.status(400).json({ success: false, message: error.message });
  }
};

// PUT /api/admin/products/:id
const updateProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = { ...req.body, updatedBy: req.admin._id };

    // If name changed, reset slug so the pre-save hook regenerates it
    if (updates.name) updates.slug = undefined;

    const product = await Product.findByIdAndUpdate(id, updates, { new: true, runValidators: true });
    if (!product) return res.status(404).json({ success: false, message: 'Product not found.' });

    return res.json({ success: true, message: 'Product updated.', data: product });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

// PATCH /api/admin/products/:id/toggle-status
const toggleProductStatus = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ success: false, message: 'Product not found.' });

    product.isActive = !product.isActive;
    product.updatedBy = req.admin._id;
    await product.save();

    return res.json({
      success: true,
      message: `Product ${product.isActive ? 'activated' : 'deactivated'}.`,
      data: { id: product._id, isActive: product.isActive },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to update product status.' });
  }
};

// DELETE /api/admin/products/:id  (soft delete by deactivating)
const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      { isActive: false, updatedBy: req.admin._id },
      { new: true }
    );
    if (!product) return res.status(404).json({ success: false, message: 'Product not found.' });

    return res.json({ success: true, message: 'Product removed from storefront.' });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to delete product.' });
  }
};

module.exports = {
  listProducts,
  getProduct,
  adminListProducts,
  adminGetProduct,
  createProduct,
  updateProduct,
  toggleProductStatus,
  deleteProduct,
};
