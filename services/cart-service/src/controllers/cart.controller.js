const cartService = require('../services/cart.service');
const { getRedisClient } = require('../utils/redis');

const getCart = async (req, res, next) => {
  try {
    const redis = getRedisClient();
    const cart = await cartService.getCart(redis, req.user.id);
    const total = cartService.getCartTotal(cart);
    res.json({ status: 'success', data: { cart, total: total.toFixed(2) } });
  } catch (err) { next(err); }
};

const addItem = async (req, res, next) => {
  try {
    const { product_id, quantity = 1, product_data } = req.body;
    if (!product_id || quantity < 1) {
      return res.status(400).json({ status: 'error', message: 'product_id and positive quantity required' });
    }
    const redis = getRedisClient();
    const cart = await cartService.addItem(redis, req.user.id, { product_id, quantity, product_data: product_data || {} });
    res.json({ status: 'success', data: { cart } });
  } catch (err) { next(err); }
};

const updateItem = async (req, res, next) => {
  try {
    const { quantity } = req.body;
    if (!quantity || quantity < 1) {
      return res.status(400).json({ status: 'error', message: 'Positive quantity required' });
    }
    const redis = getRedisClient();
    const cart = await cartService.updateItem(redis, req.user.id, parseInt(req.params.productId), quantity);
    res.json({ status: 'success', data: { cart } });
  } catch (err) { next(err); }
};

const removeItem = async (req, res, next) => {
  try {
    const redis = getRedisClient();
    const cart = await cartService.removeItem(redis, req.user.id, parseInt(req.params.productId));
    res.json({ status: 'success', data: { cart } });
  } catch (err) { next(err); }
};

const clearCart = async (req, res, next) => {
  try {
    const redis = getRedisClient();
    await cartService.clearCart(redis, req.user.id);
    res.json({ status: 'success', message: 'Cart cleared' });
  } catch (err) { next(err); }
};

module.exports = { getCart, addItem, updateItem, removeItem, clearCart };
