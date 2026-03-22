const { Category } = require('../models/index');

const slugify = (text) => text.toLowerCase().replace(/\s+/g, '-').replace(/[^\w-]/g, '');

const listCategories = async (req, res, next) => {
  try {
    const categories = await Category.findAll({ order: [['name', 'ASC']] });
    res.json({ status: 'success', data: { categories } });
  } catch (err) { next(err); }
};

const createCategory = async (req, res, next) => {
  try {
    const { name, description, parent_id, image_url } = req.body;
    const category = await Category.create({ name, slug: slugify(name), description, parent_id, image_url });
    res.status(201).json({ status: 'success', data: { category } });
  } catch (err) { next(err); }
};

const updateCategory = async (req, res, next) => {
  try {
    const [updated] = await Category.update(req.body, { where: { id: req.params.id } });
    if (!updated) return res.status(404).json({ status: 'error', message: 'Category not found' });
    const category = await Category.findByPk(req.params.id);
    res.json({ status: 'success', data: { category } });
  } catch (err) { next(err); }
};

module.exports = { listCategories, createCategory, updateCategory };
