// =========================================
// StudyKit — routes/users.js
// GET  /api/users/profile
// PUT  /api/users/profile
// POST /api/users/tool-data/:tool
// GET  /api/users/tool-data/:tool
// =========================================
const express = require('express');
const router  = express.Router();
const User    = require('../models/User');
const { protect } = require('../middleware/auth');

// GET profile
router.get('/profile', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    res.json({ success: true, user });
  } catch(err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT update profile
router.put('/profile', protect, async (req, res) => {
  try {
    const { name, phone, country } = req.body;
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { name, phone, country },
      { new: true, runValidators: true }
    );
    res.json({ success: true, user });
  } catch(err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT change password
router.put('/change-password', protect, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id).select('+password');

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) return res.status(401).json({ error: 'Current password is incorrect.' });

    user.password = newPassword;
    await user.save();
    res.json({ success: true, message: 'Password updated successfully.' });
  } catch(err) {
    res.status(500).json({ error: err.message });
  }
});

// ---- TOOL DATA SYNC ----
// POST /api/users/tool-data/:tool — save tool data to cloud
router.post('/tool-data/:tool', protect, async (req, res) => {
  try {
    const { tool } = req.params;
    const validTools = ['planner','notes','flashcards','weekly','gpa','countdown'];
    if (!validTools.includes(tool)) {
      return res.status(400).json({ error: 'Invalid tool name.' });
    }

    await User.findByIdAndUpdate(req.user._id, {
      [`toolData.${tool}`]: req.body.data
    });

    res.json({ success: true, message: `${tool} data saved to cloud.` });
  } catch(err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/users/tool-data/:tool — load tool data from cloud
router.get('/tool-data/:tool', protect, async (req, res) => {
  try {
    const { tool } = req.params;
    const user = await User.findById(req.user._id).select(`toolData.${tool}`);
    res.json({ success: true, data: user.toolData?.[tool] || null });
  } catch(err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/users/tool-data — load ALL tool data at once
router.get('/tool-data', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('toolData');
    res.json({ success: true, toolData: user.toolData || {} });
  } catch(err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;