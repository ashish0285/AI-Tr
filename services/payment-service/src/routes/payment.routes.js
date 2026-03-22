const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/payment.controller');
const { authenticate } = require('../middleware/auth');

// Stripe webhook - raw body needed
router.post('/webhook', express.raw({ type: 'application/json' }), ctrl.stripeWebhook);

router.use(authenticate);
router.post('/intent', ctrl.createPaymentIntent);
router.get('/order/:orderId', ctrl.getPayment);

module.exports = router;
