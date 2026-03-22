const authService = require('../services/auth.service');
const { getRedisClient } = require('../utils/redis');

const register = async (req, res, next) => {
  try {
    const user = await authService.register(req.body);
    res.status(201).json({ status: 'success', data: { user } });
  } catch (err) {
    next(err);
  }
};

const login = async (req, res, next) => {
  try {
    const redis = getRedisClient();
    const result = await authService.login(req.body, redis);
    res.json({ status: 'success', data: result });
  } catch (err) {
    next(err);
  }
};

const refresh = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return res.status(400).json({ status: 'error', message: 'Refresh token required' });
    }
    const redis = getRedisClient();
    const tokens = await authService.refreshAccessToken(refreshToken, redis);
    res.json({ status: 'success', data: tokens });
  } catch (err) {
    next(err);
  }
};

const logout = async (req, res, next) => {
  try {
    const redis = getRedisClient();
    await authService.logout(req.user.id, redis);
    res.json({ status: 'success', message: 'Logged out' });
  } catch (err) {
    next(err);
  }
};

const verify = (req, res) => {
  res.json({ status: 'success', data: { user: req.user } });
};

module.exports = { register, login, refresh, logout, verify };
