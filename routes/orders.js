// =========================================
// StudyKit — routes/orders.js
// GET /api/orders/my          (user orders)
// GET /api/orders/:id         (single order)
// GET /api/orders             (admin - all)
// =========================================
const express = require('express');
const router  = express.Router();
const Order   = require('../models/Order');
const { protect, adminOnly } = require('../middleware/auth');

// GET my orders
router.get('/my', protect, async (req, res) => {
  try {
    const orders = await Order.find({ 'customer.email': req.user.email })
      .sort({ createdAt: -1 });
    res.json({ success: true, orders });
  } catch(err) {
    res.status(500).json({ error: err.message });
  }
});

// GET single order by token
router.get('/by-token/:token', async (req, res) => {
  try {
    const order = await Order.findOne({ 'download.token': req.params.token });
    if (!order) return res.status(404).json({ error: 'Order not found.' });
    res.json({ success: true, order });
  } catch(err) {
    res.status(500).json({ error: err.message });
  }
});

// GET all orders (admin)
router.get('/', protect, adminOnly, async (req, res) => {
  try {
    const { page=1, limit=20, status } = req.query;
    const filter = status ? { 'payment.status': status } : {};
    const orders = await Order.find(filter)
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);
    const total = await Order.countDocuments(filter);
    res.json({ success: true, orders, total, pages: Math.ceil(total/limit) });
  } catch(err) {
    res.status(500).json({ error: err.message });
  }
});

// GET dashboard stats (admin)
router.get('/stats/dashboard', protect, adminOnly, async (req, res) => {
  try {
    const totalOrders    = await Order.countDocuments({ 'payment.status': 'completed' });
    const totalRevenueAgg = await Order.aggregate([
      { $match: { 'payment.status': 'completed' } },
      { $group: { _id: null, total: { $sum: '$payment.amountUSD' } } }
    ]);
    const totalRevenue = totalRevenueAgg[0]?.total || 0;

    const recentOrders = await Order.find({ 'payment.status': 'completed' })
      .sort({ createdAt: -1 }).limit(5);

    const topProducts = await Order.aggregate([
      { $match: { 'payment.status': 'completed' } },
      { $group: { _id: '$product.id', name: { $first: '$product.name' }, count: { $sum: 1 }, revenue: { $sum: '$payment.amountUSD' } } },
      { $sort: { count: -1 } }, { $limit: 5 }
    ]);

    res.json({ success: true, stats: { totalOrders, totalRevenue, recentOrders, topProducts } });
  } catch(err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;