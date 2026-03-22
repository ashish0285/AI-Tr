const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const orderRoutes = require('./routes/order.routes');

const app = express();
app.use(helmet());
app.use(cors());
app.use(express.json());

app.get('/health', (req, res) => res.json({ status: 'ok', service: 'order-service' }));
app.use('/api/orders', orderRoutes);

app.use((req, res) => res.status(404).json({ status: 'error', message: 'Route not found' }));
app.use((err, req, res, next) => {
  const status = err.status || 500;
  res.status(status).json({ status: 'error', message: status < 500 ? err.message : 'Internal server error' });
});

module.exports = app;
