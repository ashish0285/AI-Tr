const { Order, OrderItem } = require('../models/index');

const createOrder = async (req, res, next) => {
  try {
    const { items, shipping_address, notes } = req.body;

    const total_amount = items.reduce(
      (sum, item) => sum + parseFloat(item.unit_price) * item.quantity,
      0
    );

    const order = await Order.create(
      {
        buyer_id: req.user.id,
        total_amount: total_amount.toFixed(2),
        shipping_address,
        notes,
        items: items.map((item) => ({
          product_id: item.product_id,
          seller_id: item.seller_id,
          quantity: item.quantity,
          unit_price: item.unit_price,
          product_snapshot: item.product_snapshot || {},
        })),
      },
      { include: [{ association: 'items' }] }
    );

    res.status(201).json({ status: 'success', data: { order } });
  } catch (err) { next(err); }
};

const listOrders = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, status } = req.query;
    const where = {};

    if (req.user.role === 'buyer') where.buyer_id = req.user.id;
    if (status) where.status = status;

    const { count, rows } = await Order.findAndCountAll({
      where,
      include: [{ association: 'items' }],
      limit: parseInt(limit),
      offset: (parseInt(page) - 1) * parseInt(limit),
      order: [['created_at', 'DESC']],
    });

    res.json({ status: 'success', data: { orders: rows, total: count } });
  } catch (err) { next(err); }
};

const getOrder = async (req, res, next) => {
  try {
    const where = { id: req.params.id };
    if (req.user.role === 'buyer') where.buyer_id = req.user.id;

    const order = await Order.findOne({ where, include: [{ association: 'items' }] });
    if (!order) return res.status(404).json({ status: 'error', message: 'Order not found' });

    res.json({ status: 'success', data: { order } });
  } catch (err) { next(err); }
};

const updateOrderStatus = async (req, res, next) => {
  try {
    const { status, tracking_number } = req.body;
    const updates = { status };
    if (tracking_number) updates.tracking_number = tracking_number;

    const [updated] = await Order.update(updates, { where: { id: req.params.id } });
    if (!updated) return res.status(404).json({ status: 'error', message: 'Order not found' });

    const order = await Order.findByPk(req.params.id, { include: [{ association: 'items' }] });
    res.json({ status: 'success', data: { order } });
  } catch (err) { next(err); }
};

const cancelOrder = async (req, res, next) => {
  try {
    const order = await Order.findOne({ where: { id: req.params.id, buyer_id: req.user.id } });
    if (!order) return res.status(404).json({ status: 'error', message: 'Order not found' });
    if (!['pending', 'confirmed'].includes(order.status)) {
      return res.status(400).json({ status: 'error', message: 'Order cannot be cancelled at this stage' });
    }
    await order.update({ status: 'cancelled' });
    res.json({ status: 'success', data: { order } });
  } catch (err) { next(err); }
};

module.exports = { createOrder, listOrders, getOrder, updateOrderStatus, cancelOrder };
