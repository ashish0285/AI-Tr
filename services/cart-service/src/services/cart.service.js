const CART_TTL = 7 * 24 * 3600; // 7 days

const cartKey = (userId) => `cart:${userId}`;

const getCart = async (redis, userId) => {
  const data = await redis.get(cartKey(userId));
  return data ? JSON.parse(data) : { items: [], updated_at: new Date().toISOString() };
};

const saveCart = async (redis, userId, cart) => {
  cart.updated_at = new Date().toISOString();
  await redis.setex(cartKey(userId), CART_TTL, JSON.stringify(cart));
  return cart;
};

const addItem = async (redis, userId, { product_id, quantity, product_data }) => {
  const cart = await getCart(redis, userId);
  const existing = cart.items.find((i) => i.product_id === product_id);

  if (existing) {
    existing.quantity += quantity;
  } else {
    cart.items.push({ product_id, quantity, ...product_data });
  }

  return saveCart(redis, userId, cart);
};

const updateItem = async (redis, userId, productId, quantity) => {
  const cart = await getCart(redis, userId);
  const item = cart.items.find((i) => i.product_id === productId);
  if (!item) {
    const err = new Error('Item not in cart');
    err.status = 404;
    throw err;
  }
  item.quantity = quantity;
  return saveCart(redis, userId, cart);
};

const removeItem = async (redis, userId, productId) => {
  const cart = await getCart(redis, userId);
  cart.items = cart.items.filter((i) => i.product_id !== productId);
  return saveCart(redis, userId, cart);
};

const clearCart = async (redis, userId) => {
  await redis.del(cartKey(userId));
};

const getCartTotal = (cart) => {
  return cart.items.reduce((sum, item) => sum + parseFloat(item.price || 0) * item.quantity, 0);
};

module.exports = { getCart, addItem, updateItem, removeItem, clearCart, getCartTotal };
