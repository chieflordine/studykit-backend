// =========================================
// StudyKit — routes/webhooks.js
// Listens for payment events from gateways
// These fire automatically after payment
// =========================================
const express = require('express');
const router  = express.Router();
const stripe  = require('stripe')(process.env.STRIPE_SECRET_KEY);
const Order   = require('../models/Order');
const emailService = require('../config/email');

// =========================================
// STRIPE WEBHOOK
// POST /api/webhooks/stripe
// =========================================
router.post('/stripe', async (req, res) => {
  const sig = req.headers['stripe-signature'];
  let event;

  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch(err) {
    console.error('Stripe webhook signature error:', err.message);
    return res.status(400).json({ error: `Webhook error: ${err.message}` });
  }

  switch (event.type) {
    case 'payment_intent.succeeded': {
      const intent = event.data.object;
      const order  = await Order.findOneAndUpdate(
        { 'payment.transactionId': intent.id },
        { 'payment.status': 'completed', 'payment.paidAt': new Date() },
        { new: true }
      );
      if (order && !order.emailSent) {
        await emailService.sendOrderConfirmation(order);
        order.emailSent = true;
        await order.save();
      }
      console.log('✅ Stripe payment succeeded:', intent.id);
      break;
    }
    case 'payment_intent.payment_failed': {
      const intent = event.data.object;
      await Order.findOneAndUpdate(
        { 'payment.transactionId': intent.id },
        { 'payment.status': 'failed' }
      );
      console.log('❌ Stripe payment failed:', intent.id);
      break;
    }
    case 'charge.refunded': {
      const charge = event.data.object;
      await Order.findOneAndUpdate(
        { 'payment.transactionId': charge.payment_intent },
        { 'payment.status': 'refunded' }
      );
      console.log('↩️ Stripe refund processed:', charge.id);
      break;
    }
  }

  res.json({ received: true });
});

// =========================================
// PAYSTACK WEBHOOK
// POST /api/webhooks/paystack
// =========================================
router.post('/paystack', async (req, res) => {
  const crypto = require('crypto');
  const hash   = crypto
    .createHmac('sha512', process.env.PAYSTACK_SECRET_KEY)
    .update(req.body)
    .digest('hex');

  if (hash !== req.headers['x-paystack-signature']) {
    return res.status(401).json({ error: 'Invalid signature.' });
  }

  const event = JSON.parse(req.body);

  if (event.event === 'charge.success') {
    const ref   = event.data.reference;
    const order = await Order.findOneAndUpdate(
      { orderId: ref },
      { 'payment.status': 'completed', 'payment.paidAt': new Date(), 'payment.transactionId': event.data.id },
      { new: true }
    );
    if (order && !order.emailSent) {
      await emailService.sendOrderConfirmation(order);
      order.emailSent = true;
      await order.save();
    }
    console.log('✅ Paystack payment verified:', ref);
  }

  res.sendStatus(200);
});

// =========================================
// FLUTTERWAVE WEBHOOK
// POST /api/webhooks/flutterwave
// =========================================
router.post('/flutterwave', async (req, res) => {
  const secretHash = process.env.FLUTTERWAVE_SECRET_KEY;
  const signature  = req.headers['verif-hash'];

  if (signature !== secretHash) {
    return res.status(401).json({ error: 'Invalid signature.' });
  }

  const event = JSON.parse(req.body);

  if (event.event === 'charge.completed' && event.data.status === 'successful') {
    const txRef = event.data.tx_ref;
    const order = await Order.findOneAndUpdate(
      { orderId: txRef },
      { 'payment.status': 'completed', 'payment.paidAt': new Date(), 'payment.transactionId': event.data.id },
      { new: true }
    );
    if (order && !order.emailSent) {
      await emailService.sendOrderConfirmation(order);
      order.emailSent = true;
      await order.save();
    }
    console.log('✅ Flutterwave payment verified:', txRef);
  }

  res.sendStatus(200);
});

module.exports = router;