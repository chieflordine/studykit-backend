// =========================================
// StudyKit — routes/downloads.js
// GET /api/downloads/:token
// Validates token, checks expiry,
// returns real download links
// =========================================
const express = require('express');
const router  = express.Router();
const Order   = require('../models/Order');

// Product download file IDs (from .env)
const DOWNLOAD_FILES = {
  1: process.env.PRODUCT_1_FILE_ID,
  2: process.env.PRODUCT_2_FILE_ID,
  3: process.env.PRODUCT_3_FILE_ID,
  4: process.env.PRODUCT_4_FILE_ID,
  5: process.env.PRODUCT_5_FILE_ID,
  6: process.env.PRODUCT_6_FILE_ID,
};

// GET /api/downloads/:token
router.get('/:token', async (req, res) => {
  try {
    const { token } = req.params;

    const order = await Order.findOne({ 'download.token': token });

    if (!order) {
      return res.status(404).json({ error: 'Invalid download link.' });
    }

    // Check payment status
    if (order.payment.status !== 'completed') {
      return res.status(403).json({ error: 'Payment not completed for this order.' });
    }

    // Check expiry
    if (new Date() > order.download.expiry) {
      return res.status(410).json({ error: 'Download link has expired. Please contact support.' });
    }

    // Check download count
    if (order.download.count >= order.download.maxCount) {
      return res.status(429).json({ error: `Download limit reached (max ${order.download.maxCount}). Please contact support.` });
    }

    // Get file ID
    const fileId = DOWNLOAD_FILES[order.product.id];
    if (!fileId) {
      return res.status(404).json({ error: 'Product file not found. Please contact support.' });
    }

    // Increment download count
    order.download.count++;
    order.download.lastDownloadAt = new Date();
    await order.save();

    // Return download info
    res.json({
      success: true,
      order: {
        orderId:     order.orderId,
        productName: order.product.name,
        formats:     order.product.formats,
        customer:    order.customer.name,
        date:        order.createdAt,
        downloadsLeft: order.download.maxCount - order.download.count,
        expiresAt:   order.download.expiry
      },
      files: order.product.formats.map(format => ({
        format,
        url: `${process.env.DOWNLOAD_BASE_URL}${fileId}_${format.toLowerCase().replace(/\s/g,'_')}`,
        size: getFileSize(format)
      }))
    });

  } catch(err) {
    res.status(500).json({ error: err.message });
  }
});

function getFileSize(format) {
  const sizes = { 'PDF':'2.4 MB','Notion':'1.1 MB','Google Docs':'0.8 MB','Word':'1.6 MB','Excel':'0.9 MB','Anki Deck':'0.5 MB' };
  return sizes[format] || '1.0 MB';
}

// POST /api/downloads/resend-link
router.post('/resend-link', async (req, res) => {
  try {
    const { email, orderId } = req.body;
    const emailService = require('../config/email');

    const order = await Order.findOne({ orderId, 'customer.email': email.toLowerCase() });
    if (!order) {
      return res.status(404).json({ error: 'Order not found with this email.' });
    }

    await emailService.sendOrderConfirmation(order);
    res.json({ success: true, message: 'Download link resent to your email!' });

  } catch(err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;