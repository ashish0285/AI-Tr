const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/user.model');

const SALT_ROUNDS = 12;

const generateTokens = (user) => {
  const payload = { id: user.id, email: user.email, role: user.role };

  const accessToken = jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '15m',
  });

  const refreshToken = jwt.sign(
    { id: user.id },
    process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d' }
  );

  return { accessToken, refreshToken };
};

const register = async ({ name, email, password, role }) => {
  const existing = await User.findOne({ where: { email } });
  if (existing) {
    const err = new Error('Email already registered');
    err.status = 409;
    throw err;
  }

  const password_hash = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await User.create({ name, email, password_hash, role: role || 'buyer' });

  const { password_hash: _, ...userWithoutPassword } = user.toJSON();
  return userWithoutPassword;
};

const login = async ({ email, password }, redis) => {
  const user = await User.findOne({ where: { email, is_active: true } });
  if (!user) {
    const err = new Error('Invalid credentials');
    err.status = 401;
    throw err;
  }

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) {
    const err = new Error('Invalid credentials');
    err.status = 401;
    throw err;
  }

  const { accessToken, refreshToken } = generateTokens(user);

  // Store refresh token in Redis with 7d TTL
  await redis.setex(`refresh:${user.id}`, 7 * 24 * 3600, refreshToken);

  return { accessToken, refreshToken, user: { id: user.id, name: user.name, email: user.email, role: user.role } };
};

const refreshAccessToken = async (refreshToken, redis) => {
  let decoded;
  try {
    decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET);
  } catch {
    const err = new Error('Invalid refresh token');
    err.status = 401;
    throw err;
  }

  const stored = await redis.get(`refresh:${decoded.id}`);
  if (!stored || stored !== refreshToken) {
    const err = new Error('Refresh token revoked');
    err.status = 401;
    throw err;
  }

  const user = await User.findByPk(decoded.id);
  if (!user || !user.is_active) {
    const err = new Error('User not found or inactive');
    err.status = 401;
    throw err;
  }

  const tokens = generateTokens(user);
  await redis.setex(`refresh:${user.id}`, 7 * 24 * 3600, tokens.refreshToken);

  return tokens;
};

const logout = async (userId, redis) => {
  await redis.del(`refresh:${userId}`);
};

module.exports = { register, login, refreshAccessToken, logout };
