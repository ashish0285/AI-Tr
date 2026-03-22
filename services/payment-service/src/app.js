const express = require('express');
const helmet = require('helmet');
const cors = require('cors');

const app = express();
app.use(helmet());
app.use(cors());

// Raw body for Stripe webhooks
app.use('/api/payments/webhook', express.raw({ type: 'application/json' }));
app.use(express.json());

const paymentRoutes = require('./routes/payment.routes');

app.get('/health', (req, res) => res.json({ status: 'ok', service: 'payment-service' }));
app.use('/api/payments', paymentRoutes);

app.use((req, res) => res.status(404).json({ status: 'error', message: 'Route not found' }));
app.use((err, req, res, next) => {
  const status = err.status || 500;
  res.status(status).json({ status: 'error', message: status < 500 ? err.message : 'Internal server error' });
});

module.exports = app;
