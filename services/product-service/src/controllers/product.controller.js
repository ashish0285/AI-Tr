const { Op } = require('sequelize');
const { Product, Category } = require('../models/index');

const slugify = (text) => text.toLowerCase().replace(/\s+/g, '-').replace(/[^\w-]/g, '');

const listProducts = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, category, search, min_price, max_price, seller_id, sort = 'created_at', order = 'DESC' } = req.query;
    const where = { is_active: true };
    if (category) where.category_id = category;
    if (seller_id) where.seller_id = seller_id;
    if (search) where.name = { [Op.iLike]: `%${search}%` };
    if (min_price || max_price) {
      where.price = {};
      if (min_price) where.price[Op.gte] = min_price;
      if (max_price) where.price[Op.lte] = max_price;
    }

    const allowedSort = ['created_at', 'price', 'rating_avg', 'name'];
    const sortField = allowedSort.includes(sort) ? sort : 'created_at';
    const { count, rows } = await Product.findAndCountAll({
      where,
      include: [{ model: Category, as: 'category', attributes: ['id', 'name', 'slug'] }],
      limit: Math.min(parseInt(limit), 100),
      offset: (parseInt(page) - 1) * parseInt(limit),
      order: [[sortField, order === 'ASC' ? 'ASC' : 'DESC']],
    });
    res.json({ status: 'success', data: { products: rows, total: count, page: parseInt(page) } });
  } catch (err) { next(err); }
};

const getProduct = async (req, res, next) => {
  try {
    const product = await Product.findOne({
      where: { id: req.params.id, is_active: true },
      include: [{ model: Category, as: 'category' }],
    });
    if (!product) return res.status(404).json({ status: 'error', message: 'Product not found' });
    res.json({ status: 'success', data: { product } });
  } catch (err) { next(err); }
};

const createProduct = async (req, res, next) => {
  try {
    const data = { ...req.body, seller_id: req.user.id, slug: slugify(req.body.name) };
    const product = await Product.create(data);
    res.status(201).json({ status: 'success', data: { product } });
  } catch (err) { next(err); }
};

const updateProduct = async (req, res, next) => {
  try {
    const where = { id: req.params.id };
    if (req.user.role === 'seller') where.seller_id = req.user.id;
    const [updated] = await Product.update(req.body, { where });
    if (!updated) return res.status(404).json({ status: 'error', message: 'Product not found' });
    const product = await Product.findByPk(req.params.id);
    res.json({ status: 'success', data: { product } });
  } catch (err) { next(err); }
};

const deleteProduct = async (req, res, next) => {
  try {
    const where = { id: req.params.id };
    if (req.user.role === 'seller') where.seller_id = req.user.id;
    const [updated] = await Product.update({ is_active: false }, { where });
    if (!updated) return res.status(404).json({ status: 'error', message: 'Product not found' });
    res.json({ status: 'success', message: 'Product deactivated' });
  } catch (err) { next(err); }
};

module.exports = { listProducts, getProduct, createProduct, updateProduct, deleteProduct };
