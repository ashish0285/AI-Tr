const { authenticate, authorize } = require('./middleware/auth');
const { errorHandler, notFound } = require('./middleware/errorHandler');
const logger = require('./utils/logger');
const { getRedisClient } = require('./utils/redis');
const { validate, registerSchema, loginSchema, productSchema, orderSchema } = require('./utils/validators');

module.exports = {
  authenticate,
  authorize,
  errorHandler,
  notFound,
  logger,
  getRedisClient,
  validate,
  registerSchema,
  loginSchema,
  productSchema,
  orderSchema,
};
