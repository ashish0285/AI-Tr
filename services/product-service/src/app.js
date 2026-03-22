const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const productRoutes = require('./routes/product.routes');

const app = express();
app.use(helmet());
app.use(cors());
app.use(express.json());

app.get('/health', (req, res) => res.json({ status: 'ok', service: 'product-service' }));
app.use('/api/products', productRoutes);
app.use('/api/categories', require('express').Router().get('/', require('./controllers/category.controller').listCategories));

app.use((req, res) => res.status(404).json({ status: 'error', message: 'Route not found' }));
app.use((err, req, res, next) => {
  const status = err.status || 500;
  res.status(status).json({ status: 'error', message: status < 500 ? err.message : 'Internal server error' });
});

module.exports = app;
