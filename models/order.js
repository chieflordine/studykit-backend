// =========================================
// StudyKit — models/Order.js
// =========================================
const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');

const OrderSchema = new mongoose.Schema({
  orderId: {
    type: String,
    default: () => 'SK-' + uuidv4().substr(0,8).toUpperCase(),
    unique: true
  },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },

  // Customer info (for guest checkout)
  customer: {
    name:    { type: String, required: true },
    email:   { type: String, required: true },
    country: { type: String }
  },

  // Product
  product: {
    id:       { type: Number, required: true },
    name:     { type: String, required: true },
    category: { type: String },
    icon:     { type: String },
    formats:  [String],
    price:    { type: Number, required: true }
  },

  // Payment
  payment: {
    method:    { type: String }, // card, mpesa, paystack, flutterwave, upi, paypal
    provider:  { type: String }, // stripe, paystack, flutterwave, razorpay
    currency:  { type: String, default: 'USD' },
    amountUSD: { type: Number },
    amountLocal:{ type: Number },
    transactionId: { type: String },
    status:    { type: String, enum: ['pending','completed','failed','refunded'], default: 'pending' },
    paidAt:    { type: Date }
  },

  // Download
  download: {
    token:      { type: String, default: () => uuidv4() },
    count:      { type: Number, default: 0 },
    maxCount:   { type: Number, default: 5 },
    expiry:     { type: Date, default: () => new Date(Date.now() + 7*24*60*60*1000) }, // 7 days
    lastDownloadAt: { type: Date }
  },

  // Discount
  discount: {
    code:   { type: String },
    amount: { type: Number, default: 0 }
  },

  emailSent: { type: Boolean, default: false },

}, { timestamps: true });

module.exports = mongoose.model('Order', OrderSchema);