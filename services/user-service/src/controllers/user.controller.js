const { User, Address } = require('../models/user.model');

const getProfile = async (req, res, next) => {
  try {
    const user = await User.findByPk(req.user.id, {
      attributes: { exclude: ['password_hash'] },
      include: [{ association: 'addresses' }],
    });
    if (!user) return res.status(404).json({ status: 'error', message: 'User not found' });
    res.json({ status: 'success', data: { user } });
  } catch (err) { next(err); }
};

const updateProfile = async (req, res, next) => {
  try {
    const { name, phone, avatar_url } = req.body;
    const [updated] = await User.update({ name, phone, avatar_url }, { where: { id: req.user.id } });
    if (!updated) return res.status(404).json({ status: 'error', message: 'User not found' });
    const user = await User.findByPk(req.user.id, { attributes: { exclude: ['password_hash'] } });
    res.json({ status: 'success', data: { user } });
  } catch (err) { next(err); }
};

// Admin: list all users
const listUsers = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, role } = req.query;
    const where = role ? { role } : {};
    const { count, rows } = await User.findAndCountAll({
      where,
      attributes: { exclude: ['password_hash'] },
      limit: parseInt(limit),
      offset: (parseInt(page) - 1) * parseInt(limit),
      order: [['created_at', 'DESC']],
    });
    res.json({ status: 'success', data: { users: rows, total: count, page: parseInt(page), limit: parseInt(limit) } });
  } catch (err) { next(err); }
};

// Admin: get user by id
const getUserById = async (req, res, next) => {
  try {
    const user = await User.findByPk(req.params.id, {
      attributes: { exclude: ['password_hash'] },
      include: [{ association: 'addresses' }],
    });
    if (!user) return res.status(404).json({ status: 'error', message: 'User not found' });
    res.json({ status: 'success', data: { user } });
  } catch (err) { next(err); }
};

// Admin: update user role
const updateUserRole = async (req, res, next) => {
  try {
    const { role } = req.body;
    const [updated] = await User.update({ role }, { where: { id: req.params.id } });
    if (!updated) return res.status(404).json({ status: 'error', message: 'User not found' });
    res.json({ status: 'success', message: 'Role updated' });
  } catch (err) { next(err); }
};

// Admin: deactivate user
const deactivateUser = async (req, res, next) => {
  try {
    const [updated] = await User.update({ is_active: false }, { where: { id: req.params.id } });
    if (!updated) return res.status(404).json({ status: 'error', message: 'User not found' });
    res.json({ status: 'success', message: 'User deactivated' });
  } catch (err) { next(err); }
};

// Address endpoints
const addAddress = async (req, res, next) => {
  try {
    const address = await Address.create({ ...req.body, user_id: req.user.id });
    res.status(201).json({ status: 'success', data: { address } });
  } catch (err) { next(err); }
};

const listAddresses = async (req, res, next) => {
  try {
    const addresses = await Address.findAll({ where: { user_id: req.user.id } });
    res.json({ status: 'success', data: { addresses } });
  } catch (err) { next(err); }
};

const deleteAddress = async (req, res, next) => {
  try {
    const deleted = await Address.destroy({ where: { id: req.params.addressId, user_id: req.user.id } });
    if (!deleted) return res.status(404).json({ status: 'error', message: 'Address not found' });
    res.json({ status: 'success', message: 'Address deleted' });
  } catch (err) { next(err); }
};

module.exports = { getProfile, updateProfile, listUsers, getUserById, updateUserRole, deactivateUser, addAddress, listAddresses, deleteAddress };
