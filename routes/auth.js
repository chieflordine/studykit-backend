// =========================================
// StudyKit — routes/auth.js
// POST /api/auth/signup
// POST /api/auth/login
// GET  /api/auth/me
// POST /api/auth/forgot-password
// =========================================
const express  = require('express');
const router   = express.Router();
const User     = require('../models/User');
const { protect, generateToken } = require('../middleware/auth');
const emailService = require('../config/email');

// ---- SIGN UP ----
router.post('/signup', async (req, res) => {
  try {
    const { name, email, password, age, phone, country } = req.body;

    // Validate
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email and password are required.' });
    }
    if (password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters.' });
    }

    // Check existing user
    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(400).json({ error: 'An account with this email already exists.' });
    }

    // Create user
    const user = await User.create({ name, email, password, age, phone, country });

    // Send welcome email
    try {
      await emailService.sendWelcomeEmail(user.email, user.name);
    } catch(e) {
      console.warn('Welcome email failed:', e.message);
    }

    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      token,
      user: { id: user._id, name: user.name, email: user.email, role: user.role }
    });

  } catch(err) {
    if (err.code === 11000) {
      return res.status(400).json({ error: 'Email already registered.' });
    }
    res.status(500).json({ error: err.message });
  }
});

// ---- LOGIN ----
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    // Find user with password
    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
    if (!user) {
      return res.status(401).json({ error: 'Incorrect email or password.' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Incorrect email or password.' });
    }

    // Update last login
    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });

    const token = generateToken(user._id);

    res.json({
      success: true,
      token,
      user: { id: user._id, name: user.name, email: user.email, role: user.role }
    });

  } catch(err) {
    res.status(500).json({ error: err.message });
  }
});

// ---- GET CURRENT USER ----
router.get('/me', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .populate('purchases');
    res.json({ success: true, user });
  } catch(err) {
    res.status(500).json({ error: err.message });
  }
});

// ---- FORGOT PASSWORD ----
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email: email.toLowerCase() });

    // Always return success (security — don't reveal if email exists)
    if (!user) {
      return res.json({ success: true, message: 'If this email exists, a reset link has been sent.' });
    }

    // Generate reset token
    const crypto = require('crypto');
    const token  = crypto.randomBytes(32).toString('hex');
    user.resetPasswordToken   = crypto.createHash('sha256').update(token).digest('hex');
    user.resetPasswordExpires = Date.now() + 10 * 60 * 1000; // 10 mins
    await user.save({ validateBeforeSave: false });

    // Send email
    const resetUrl = `${process.env.FRONTEND_URL}/reset-password.html?token=${token}`;
    try {
      await emailService.sendPasswordResetEmail(user.email, user.name, resetUrl);
    } catch(e) {
      console.warn('Reset email failed:', e.message);
    }

    res.json({ success: true, message: 'If this email exists, a reset link has been sent.' });

  } catch(err) {
    res.status(500).json({ error: err.message });
  }
});

// ---- RESET PASSWORD ----
router.post('/reset-password', async (req, res) => {
  try {
    const { token, password } = req.body;
    const crypto = require('crypto');
    const hashed = crypto.createHash('sha256').update(token).digest('hex');

    const user = await User.findOne({
      resetPasswordToken:   hashed,
      resetPasswordExpires: { $gt: Date.now() }
    });

    if (!user) {
      return res.status(400).json({ error: 'Invalid or expired reset token.' });
    }

    user.password             = password;
    user.resetPasswordToken   = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    res.json({ success: true, message: 'Password reset successfully.' });

  } catch(err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;