const Stripe = require('stripe');
const Payment = require('../models/payment.model');

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || 'sk_test_placeholder');

const createPaymentIntent = async (req, res, next) => {
  try {
    const { order_id, amount, currency = 'USD' } = req.body;

    const existing = await Payment.findOne({ where: { order_id } });
    if (existing && existing.status === 'succeeded') {
      return res.status(409).json({ status: 'error', message: 'Order already paid' });
    }

    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(parseFloat(amount) * 100), // cents
      currency: currency.toLowerCase(),
      metadata: { order_id: String(order_id), user_id: String(req.user.id) },
    });

    const payment = await Payment.upsert({
      order_id,
      user_id: req.user.id,
      amount,
      currency,
      stripe_payment_intent_id: paymentIntent.id,
      stripe_client_secret: paymentIntent.client_secret,
      status: 'pending',
    });

    res.status(201).json({
      status: 'success',
      data: {
        client_secret: paymentIntent.client_secret,
        payment_intent_id: paymentIntent.id,
      },
    });
  } catch (err) { next(err); }
};

const getPayment = async (req, res, next) => {
  try {
    const payment = await Payment.findOne({ where: { order_id: req.params.orderId, user_id: req.user.id } });
    if (!payment) return res.status(404).json({ status: 'error', message: 'Payment not found' });
    res.json({ status: 'success', data: { payment } });
  } catch (err) { next(err); }
};

const stripeWebhook = async (req, res, next) => {
  try {
    const sig = req.headers['stripe-signature'];
    let event;
    try {
      event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
    } catch {
      return res.status(400).json({ status: 'error', message: 'Invalid webhook signature' });
    }

    if (event.type === 'payment_intent.succeeded') {
      const pi = event.data.object;
      await Payment.update({ status: 'succeeded' }, { where: { stripe_payment_intent_id: pi.id } });
    } else if (event.type === 'payment_intent.payment_failed') {
      const pi = event.data.object;
      await Payment.update(
        { status: 'failed', failure_reason: pi.last_payment_error?.message },
        { where: { stripe_payment_intent_id: pi.id } }
      );
    }

    res.json({ received: true });
  } catch (err) { next(err); }
};

module.exports = { createPaymentIntent, getPayment, stripeWebhook };
