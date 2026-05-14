// =========================================
// StudyKit Backend — server.js
// Main entry point
// =========================================

require('dotenv').config();
const express    = require('express');
const mongoose   = require('mongoose');
const cors       = require('cors');
const helmet     = require('helmet');
const morgan     = require('morgan');
const rateLimit  = require('express-rate-limit');

const authRoutes     = require('./routes/auth');
const productRoutes  = require('./routes/products');
const orderRoutes    = require('./routes/orders');
const paymentRoutes  = require('./routes/payments');
const downloadRoutes = require('./routes/downloads');
const userRoutes     = require('./routes/users');
const webhookRoutes  = require('./routes/webhooks');

const app  = express();
const PORT = process.env.PORT || 5000;

// =========================================
// SECURITY MIDDLEWARE
// =========================================
app.use(helmet());

// CORS — allow your frontend to connect
app.use(cors({
  origin: [
    process.env.FRONTEND_URL || 'http://localhost:5500',
    'http://127.0.0.1:5500',
    'https://studykit.netlify.app',  // update with your real domain
    'https://www.studykit.com',
  ],
  credentials: true,
  methods: ['GET','POST','PUT','DELETE','OPTIONS'],
  allowedHeaders: ['Content-Type','Authorization'],
}));

// Rate limiting — prevent abuse
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,
  message: { error: 'Too many requests. Please try again in 15 minutes.' }
});
app.use('/api/', limiter);

// Strict rate limit for auth routes
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { error: 'Too many login attempts. Please try again later.' }
});
app.use('/api/auth/', authLimiter);

// =========================================
// BODY PARSING
// Webhooks need raw body — must come BEFORE express.json()
// =========================================
app.use('/api/webhooks/stripe',     express.raw({ type: 'application/json' }));
app.use('/api/webhooks/paystack',   express.raw({ type: 'application/json' }));
app.use('/api/webhooks/flutterwave',express.raw({ type: 'application/json' }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Logging
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// =========================================
// DATABASE CONNECTION
// =========================================
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('✅ MongoDB connected'))
  .catch(err => {
    console.error('❌ MongoDB connection error:', err.message);
    process.exit(1);
  });

// =========================================
// ROUTES
// =========================================
app.get('/', (req, res) => {
  res.json({ message: '🎓 StudyKit API is running!', version: '1.0.0' });
});

app.use('/api/auth',      authRoutes);
app.use('/api/products',  productRoutes);
app.use('/api/orders',    orderRoutes);
app.use('/api/payments',  paymentRoutes);
app.use('/api/downloads', downloadRoutes);
app.use('/api/users',     userRoutes);
app.use('/api/webhooks',  webhookRoutes);

// =========================================
// ERROR HANDLER
// =========================================
app.use((err, req, res, next) => {
  console.error('Server error:', err.stack);
  res.status(err.status || 500).json({
    error: process.env.NODE_ENV === 'development'
      ? err.message
      : 'Something went wrong. Please try again.'
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found.' });
});

// =========================================
// START SERVER
// =========================================
app.listen(PORT, () => {
  console.log(`\n🚀 StudyKit backend running on http://localhost:${PORT}`);
  console.log(`📦 Environment: ${process.env.NODE_ENV}`);
  console.log(`🗄️  Database: ${process.env.MONGODB_URI?.split('@')[1] || 'not connected'}\n`);
});

module.exports = app;