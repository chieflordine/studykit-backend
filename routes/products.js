// =========================================
// StudyKit — routes/products.js
// GET    /api/products
// GET    /api/products/:id
// POST   /api/products/:id/review
// PUT    /api/products/:id (admin)
// =========================================
const express = require('express');
const router  = express.Router();
const Product = require('../models/Product');
const { protect, adminOnly } = require('../middleware/auth');

// Seed data — runs once if DB is empty
const SEED_PRODUCTS = require('../config/seedProducts');

// GET all products
router.get('/', async (req, res) => {
  try {
    let products = await Product.find({ active: true });

    // Seed DB if empty
    if (!products.length) {
      await Product.insertMany(SEED_PRODUCTS);
      products = await Product.find({ active: true });
    }

    res.json({ success: true, products });
  } catch(err) {
    res.status(500).json({ error: err.message });
  }
});

// GET single product
router.get('/:id', async (req, res) => {
  try {
    const product = await Product.findOne({ id: parseInt(req.params.id) });
    if (!product) return res.status(404).json({ error: 'Product not found.' });
    res.json({ success: true, product });
  } catch(err) {
    res.status(500).json({ error: err.message });
  }
});

// POST review
router.post('/:id/review', protect, async (req, res) => {
  try {
    const { rating, text } = req.body;
    if (!rating || !text) return res.status(400).json({ error: 'Rating and review text required.' });

    const product = await Product.findOne({ id: parseInt(req.params.id) });
    if (!product) return res.status(404).json({ error: 'Product not found.' });

    // Check user bought product
    const hasPurchased = req.user.purchases?.some(p => p.productId === product.id);
    if (!hasPurchased) {
      return res.status(403).json({ error: 'You can only review products you have purchased.' });
    }

    product.reviews.push({ user: req.user._id, name: req.user.name, rating, text });
    await product.save();

    res.json({ success: true, message: 'Review submitted!', rating: product.rating });
  } catch(err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT update product (admin only)
router.put('/:id', protect, adminOnly, async (req, res) => {
  try {
    const product = await Product.findOneAndUpdate(
      { id: parseInt(req.params.id) },
      req.body,
      { new: true, runValidators: true }
    );
    if (!product) return res.status(404).json({ error: 'Product not found.' });
    res.json({ success: true, product });
  } catch(err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;