require('dotenv').config();
const mongoose = require('mongoose');
const Admin = require('../models/Admin');
const Product = require('../models/Product');

const sampleProducts = [
  {
    name: 'Classic White Oversized Tee',
    description: 'A timeless cotton oversized t-shirt perfect for any casual look.',
    category: 'women',
    subCategory: 'tops',
    brand: 'UrbanThread',
    basePrice: 799,
    discountPercent: 10,
    tags: ['cotton', 'casual', 'oversized', 'white'],
    isFeatured: true,
    images: [{ url: 'https://example.com/images/white-tee.jpg', altText: 'White Oversized Tee', isPrimary: true }],
    variants: [
      { size: 'XS', color: 'White', sku: 'WOT-XS-WH', stock: 20 },
      { size: 'S', color: 'White', sku: 'WOT-S-WH', stock: 35 },
      { size: 'M', color: 'White', sku: 'WOT-M-WH', stock: 40 },
      { size: 'L', color: 'White', sku: 'WOT-L-WH', stock: 30 },
    ],
  },
  {
    name: 'Slim Fit Indigo Jeans',
    description: 'Premium stretch denim slim-fit jeans for an effortless everyday style.',
    category: 'men',
    subCategory: 'bottoms',
    brand: 'DenimCo',
    basePrice: 2499,
    discountPercent: 15,
    tags: ['denim', 'slim-fit', 'jeans', 'indigo'],
    isFeatured: true,
    images: [{ url: 'https://example.com/images/indigo-jeans.jpg', altText: 'Slim Fit Indigo Jeans', isPrimary: true }],
    variants: [
      { size: '28', color: 'Indigo', sku: 'SFJ-28-IN', stock: 15 },
      { size: '30', color: 'Indigo', sku: 'SFJ-30-IN', stock: 25 },
      { size: '32', color: 'Indigo', sku: 'SFJ-32-IN', stock: 20 },
      { size: '34', color: 'Indigo', sku: 'SFJ-34-IN', stock: 10 },
    ],
  },
  {
    name: 'Floral Wrap Midi Dress',
    description: 'Elegant wrap dress with a bold floral print, perfect for summer evenings.',
    category: 'women',
    subCategory: 'dresses',
    brand: 'BloomWear',
    basePrice: 1899,
    discountPercent: 0,
    tags: ['floral', 'wrap', 'midi', 'summer', 'dress'],
    isFeatured: false,
    images: [{ url: 'https://example.com/images/floral-dress.jpg', altText: 'Floral Wrap Midi Dress', isPrimary: true }],
    variants: [
      { size: 'S', color: 'Multi', sku: 'FWD-S-ML', stock: 12 },
      { size: 'M', color: 'Multi', sku: 'FWD-M-ML', stock: 18 },
      { size: 'L', color: 'Multi', sku: 'FWD-L-ML', stock: 14 },
    ],
  },
  {
    name: 'Leather Tote Bag',
    description: 'Handcrafted genuine leather tote with spacious compartments.',
    category: 'bags',
    brand: 'CraftHide',
    basePrice: 3999,
    discountPercent: 5,
    tags: ['leather', 'tote', 'handbag', 'genuine leather'],
    isFeatured: true,
    images: [{ url: 'https://example.com/images/leather-tote.jpg', altText: 'Leather Tote Bag', isPrimary: true }],
    variants: [
      { color: 'Tan', sku: 'LTB-TAN', stock: 8 },
      { color: 'Black', sku: 'LTB-BLK', stock: 10 },
      { color: 'Brown', sku: 'LTB-BRN', stock: 6 },
    ],
  },
  {
    name: 'Kids Dino Graphic Hoodie',
    description: 'Cosy fleece hoodie with fun dinosaur print for little adventurers.',
    category: 'kids',
    subCategory: 'tops',
    brand: 'TinyTrends',
    basePrice: 999,
    discountPercent: 20,
    tags: ['kids', 'hoodie', 'fleece', 'dino', 'graphic'],
    isFeatured: false,
    images: [{ url: 'https://example.com/images/dino-hoodie.jpg', altText: 'Kids Dino Hoodie', isPrimary: true }],
    variants: [
      { size: '3-4Y', color: 'Green', sku: 'KDH-3Y-GR', stock: 20 },
      { size: '5-6Y', color: 'Green', sku: 'KDH-5Y-GR', stock: 25 },
      { size: '7-8Y', color: 'Green', sku: 'KDH-7Y-GR', stock: 15 },
    ],
  },
];

const seed = async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected to MongoDB');

  // Upsert super admin
  const adminData = {
    name: process.env.ADMIN_NAME || 'Super Admin',
    email: process.env.ADMIN_EMAIL || 'admin@fashionstore.com',
    password: process.env.ADMIN_PASSWORD || 'Admin@123',
    role: 'super_admin',
  };

  let admin = await Admin.findOne({ email: adminData.email });
  if (!admin) {
    admin = await Admin.create(adminData);
    console.log(`Admin created: ${admin.email}`);
  } else {
    console.log(`Admin already exists: ${admin.email}`);
  }

  // Seed products
  let created = 0;
  for (const p of sampleProducts) {
    const exists = await Product.findOne({ name: p.name });
    if (!exists) {
      await Product.create({ ...p, createdBy: admin._id, updatedBy: admin._id });
      created++;
    }
  }

  console.log(`Seeded ${created} new product(s). Total sample products: ${sampleProducts.length}`);
  await mongoose.disconnect();
  console.log('Done.');
};

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
