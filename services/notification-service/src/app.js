const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const ctrl = require('./controllers/notification.controller');

const app = express();
app.use(helmet());
app.use(cors());
app.use(express.json());

app.get('/health', (req, res) => res.json({ status: 'ok', service: 'notification-service' }));
app.post('/api/notifications/send', ctrl.send);
app.get('/api/notifications/user/:userId', ctrl.listForUser);

app.use((req, res) => res.status(404).json({ status: 'error', message: 'Route not found' }));
app.use((err, req, res, next) => {
  const status = err.status || 500;
  res.status(status).json({ status: 'error', message: status < 500 ? err.message : 'Internal server error' });
});

module.exports = app;
