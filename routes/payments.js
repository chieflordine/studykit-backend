// =========================================
// StudyKit — routes/payments.js
// Handles all payment gateways:
// Stripe, Paystack, Flutterwave, Razorpay
// =========================================
const express = require('express');
const router  = express.Router();
const stripe  = require('stripe')(process.env.STRIPE_SECRET_KEY);
const axios   = require('axios');
const Order   = require('../models/Order');
const { protect } = require('../middleware/auth');
const emailService  = require('../config/email');

// Country → currency map
const CURRENCY_MAP = {
  KE:'KES', NG:'NGN', GH:'GHS', ZA:'ZAR', TZ:'TZS',
  UG:'UGX', RW:'RWF', US:'USD', GB:'GBP', CA:'CAD',
  AU:'AUD', IN:'INR', DE:'EUR', FR:'EUR', BR:'BRL', SG:'SGD'
};

const EXCHANGE_RATES = {
  KES:130, NGN:1550, GHS:15, ZAR:19, TZS:2580,
  UGX:3750, RWF:1350, USD:1, GBP:0.79, CAD:1.36,
  AUD:1.53, INR:83, EUR:0.92, BRL:5, SGD:1.34
};

// =========================================
// HELPER — Create order in DB
// =========================================
async function createOrder(data) {
  const order = await Order.create({
    customer:  { name: data.name, email: data.email, country: data.country },
    product:   data.product,
    payment: {
      method:    data.method,
      provider:  data.provider,
      currency:  data.currency || 'USD',
      amountUSD: data.amountUSD,
      amountLocal: data.amountLocal,
      status:    'pending'
    },
    discount: { code: data.discountCode, amount: data.discountAmount || 0 }
  });
  return order;
}

// =========================================
// STRIPE — Create Payment Intent (Card)
// POST /api/payments/stripe/intent
// =========================================
router.post('/stripe/intent', async (req, res) => {
  try {
    const { product, customer, discountCode } = req.body;

    // Calculate discount
    const DISCOUNT_CODES = { STUDYKIT10: 0.10, STUDY20: 0.20, WELCOME: 0.15 };
    const discountPct    = DISCOUNT_CODES[discountCode?.toUpperCase()] || 0;
    const discountAmount = parseFloat((product.price * discountPct).toFixed(2));
    const total          = parseFloat((product.price - discountAmount).toFixed(2));

    // Create Stripe PaymentIntent
    const paymentIntent = await stripe.paymentIntents.create({
      amount:   Math.round(total * 100), // Stripe uses cents
      currency: 'usd',
      metadata: {
        productId:   product.id,
        productName: product.name,
        customerEmail: customer.email,
        discountCode: discountCode || ''
      }
    });

    // Create pending order
    const order = await createOrder({
      name: customer.name, email: customer.email,
      country: customer.country, product,
      method: 'card', provider: 'stripe',
      currency: 'USD', amountUSD: total,
      discountCode, discountAmount
    });

    res.json({
      success: true,
      clientSecret: paymentIntent.client_secret,
      orderId: order.orderId
    });

  } catch(err) {
    console.error('Stripe intent error:', err);
    res.status(500).json({ error: err.message });
  }
});

// =========================================
// STRIPE — Confirm successful payment
// POST /api/payments/stripe/confirm
// =========================================
router.post('/stripe/confirm', async (req, res) => {
  try {
    const { paymentIntentId, orderId } = req.body;

    // Verify with Stripe
    const intent = await stripe.paymentIntents.retrieve(paymentIntentId);
    if (intent.status !== 'succeeded') {
      return res.status(400).json({ error: 'Payment not successful.' });
    }

    // Update order
    const order = await Order.findOneAndUpdate(
      { orderId },
      {
        'payment.status': 'completed',
        'payment.transactionId': paymentIntentId,
        'payment.paidAt': new Date()
      },
      { new: true }
    );

    // Send confirmation email
    await emailService.sendOrderConfirmation(order);

    res.json({ success: true, orderId: order.orderId, downloadToken: order.download.token });

  } catch(err) {
    res.status(500).json({ error: err.message });
  }
});

// =========================================
// PAYSTACK — Initialize payment
// POST /api/payments/paystack/init
// =========================================
router.post('/paystack/init', async (req, res) => {
  try {
    const { product, customer, discountCode } = req.body;
    const country  = customer.country;
    const currency = CURRENCY_MAP[country] || 'NGN';
    const rate     = EXCHANGE_RATES[currency] || 1;

    const DISCOUNT_CODES = { STUDYKIT10: 0.10, STUDY20: 0.20, WELCOME: 0.15 };
    const discountPct    = DISCOUNT_CODES[discountCode?.toUpperCase()] || 0;
    const discountAmount = parseFloat((product.price * discountPct).toFixed(2));
    const totalUSD       = product.price - discountAmount;
    const totalLocal     = Math.round(totalUSD * rate * 100); // kobo/pesewas

    // Create order
    const order = await createOrder({
      name: customer.name, email: customer.email,
      country, product, method: 'paystack',
      provider: 'paystack', currency,
      amountUSD: totalUSD, amountLocal: totalLocal / 100,
      discountCode, discountAmount
    });

    // Initialize Paystack
    const response = await axios.post(
      'https://api.paystack.co/transaction/initialize',
      {
        email:    customer.email,
        amount:   totalLocal,
        currency,
        ref:      order.orderId,
        metadata: {
          name:        customer.name,
          productId:   product.id,
          productName: product.name,
          orderId:     order.orderId
        },
        callback_url: `${process.env.FRONTEND_URL}/download.html`
      },
      { headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` } }
    );

    res.json({
      success:       true,
      authorizationUrl: response.data.data.authorization_url,
      reference:     response.data.data.reference,
      orderId:       order.orderId
    });

  } catch(err) {
    console.error('Paystack error:', err.response?.data || err.message);
    res.status(500).json({ error: err.message });
  }
});

// =========================================
// PAYSTACK — Verify payment
// GET /api/payments/paystack/verify/:reference
// =========================================
router.get('/paystack/verify/:reference', async (req, res) => {
  try {
    const { reference } = req.params;

    const response = await axios.get(
      `https://api.paystack.co/transaction/verify/${reference}`,
      { headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` } }
    );

    const data = response.data.data;
    if (data.status !== 'success') {
      return res.status(400).json({ error: 'Payment not successful.' });
    }

    const order = await Order.findOneAndUpdate(
      { orderId: reference },
      {
        'payment.status': 'completed',
        'payment.transactionId': data.id,
        'payment.paidAt': new Date()
      },
      { new: true }
    );

    await emailService.sendOrderConfirmation(order);

    res.json({ success: true, orderId: order.orderId, downloadToken: order.download.token });

  } catch(err) {
    res.status(500).json({ error: err.message });
  }
});

// =========================================
// FLUTTERWAVE — Initialize (M-Pesa, Mobile Money)
// POST /api/payments/flutterwave/init
// =========================================
router.post('/flutterwave/init', async (req, res) => {
  try {
    const { product, customer, phone, discountCode } = req.body;
    const country  = customer.country;
    const currency = CURRENCY_MAP[country] || 'KES';
    const rate     = EXCHANGE_RATES[currency] || 1;

    const DISCOUNT_CODES = { STUDYKIT10: 0.10, STUDY20: 0.20, WELCOME: 0.15 };
    const discountPct    = DISCOUNT_CODES[discountCode?.toUpperCase()] || 0;
    const discountAmount = parseFloat((product.price * discountPct).toFixed(2));
    const totalUSD       = product.price - discountAmount;
    const totalLocal     = Math.round(totalUSD * rate);

    const order = await createOrder({
      name: customer.name, email: customer.email,
      country, product, method: 'mpesa',
      provider: 'flutterwave', currency,
      amountUSD: totalUSD, amountLocal: totalLocal,
      discountCode, discountAmount
    });

    // Flutterwave STK push for M-Pesa
    const paymentMethod = country === 'KE' ? 'mpesa' :
                          country === 'GH' ? 'mobilemoneyghana' :
                          country === 'TZ' ? 'mobilemoneytanzania' :
                          country === 'UG' ? 'mobilemoneyuganda' :
                          country === 'RW' ? 'mobilemoneyrwanda' : 'mpesa';

    const response = await axios.post(
      'https://api.flutterwave.com/v3/charges?type=' + paymentMethod,
      {
        phone_number: phone,
        amount:       totalLocal,
        currency,
        email:        customer.email,
        fullname:     customer.name,
        tx_ref:       order.orderId,
        meta:         { productId: product.id, orderId: order.orderId }
      },
      { headers: { Authorization: `Bearer ${process.env.FLUTTERWAVE_SECRET_KEY}` } }
    );

    res.json({
      success:  true,
      message:  response.data.message,
      orderId:  order.orderId,
      flwRef:   response.data.data?.flw_ref
    });

  } catch(err) {
    console.error('Flutterwave error:', err.response?.data || err.message);
    res.status(500).json({ error: err.message });
  }
});

// =========================================
// FLUTTERWAVE — Verify
// GET /api/payments/flutterwave/verify/:txRef
// =========================================
router.get('/flutterwave/verify/:txRef', async (req, res) => {
  try {
    const { txRef } = req.params;

    const response = await axios.get(
      `https://api.flutterwave.com/v3/transactions/verify_by_reference?tx_ref=${txRef}`,
      { headers: { Authorization: `Bearer ${process.env.FLUTTERWAVE_SECRET_KEY}` } }
    );

    const data = response.data.data;
    if (data.status !== 'successful') {
      return res.status(400).json({ error: 'Payment not verified.' });
    }

    const order = await Order.findOneAndUpdate(
      { orderId: txRef },
      {
        'payment.status': 'completed',
        'payment.transactionId': data.id,
        'payment.paidAt': new Date()
      },
      { new: true }
    );

    await emailService.sendOrderConfirmation(order);
    res.json({ success: true, orderId: order.orderId, downloadToken: order.download.token });

  } catch(err) {
    res.status(500).json({ error: err.message });
  }
});

// =========================================
// RAZORPAY — Create Order (India/UPI)
// POST /api/payments/razorpay/order
// =========================================
router.post('/razorpay/order', async (req, res) => {
  try {
    const { product, customer, discountCode } = req.body;
    const Razorpay = require('razorpay');
    const razorpay = new Razorpay({
      key_id:     process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET
    });

    const DISCOUNT_CODES = { STUDYKIT10: 0.10, STUDY20: 0.20, WELCOME: 0.15 };
    const discountPct    = DISCOUNT_CODES[discountCode?.toUpperCase()] || 0;
    const discountAmount = parseFloat((product.price * discountPct).toFixed(2));
    const totalUSD       = product.price - discountAmount;
    const totalINR       = Math.round(totalUSD * 83 * 100); // paise

    const rzpOrder = await razorpay.orders.create({
      amount:   totalINR,
      currency: 'INR',
      receipt:  `SK-${Date.now()}`
    });

    const order = await createOrder({
      name: customer.name, email: customer.email,
      country: 'IN', product, method: 'upi',
      provider: 'razorpay', currency: 'INR',
      amountUSD: totalUSD, amountLocal: totalINR / 100,
      discountCode, discountAmount
    });

    res.json({
      success:     true,
      razorpayOrderId: rzpOrder.id,
      orderId:     order.orderId,
      keyId:       process.env.RAZORPAY_KEY_ID,
      amount:      totalINR,
      currency:    'INR'
    });

  } catch(err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;