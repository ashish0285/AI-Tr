const Redis = require('ioredis');
const logger = require('./logger.js');

let redisClient = null;

exports.getRedisClient = () => {
  if (!process.env.REDIS_URL) {
    return null;
  }

  if (!redisClient) {
    try {
      redisClient = new Redis(process.env.REDIS_URL, {
        retryStrategy: (times) => Math.min(times * 50, 2000),
        maxRetriesPerRequest: 3,
        connectTimeout: 10000,
        commandTimeout: 5000,
      });

      redisClient.on('connect', () => {
        logger.info('Redis connected');
      });

      redisClient.on('error', (err) => {
        logger.error('Redis error', { error: err.message });
        redisClient = null; // Reset client on error
      });

      redisClient.on('close', () => {
        logger.warn('Redis connection closed');
      });
    } catch (err) {
      logger.error('Failed to create Redis client', { error: err.message });
      redisClient = null;
    }
  }

  return redisClient;
};

exports.cacheGet = async (key) => {
  const client = exports.getRedisClient();
  if (!client) return null;

  try {
    const data = await client.get(key);
    return data ? JSON.parse(data) : null;
  } catch (err) {
    logger.error('Redis GET error', { key, error: err.message });
    return null;
  }
};

exports.cacheSet = async (key, value, ttlSeconds = 3600) => {
  const client = exports.getRedisClient();
  if (!client) return false;

  try {
    await client.setex(key, ttlSeconds, JSON.stringify(value));
    return true;
  } catch (err) {
    logger.error('Redis SET error', { key, error: err.message });
    return false;
  }
};

exports.cacheDel = async (key) => {
  const client = exports.getRedisClient();
  if (!client) return false;

  try {
    await client.del(key);
    return true;
  } catch (err) {
    logger.error('Redis DEL error', { key, error: err.message });
    return false;
  }
};

exports.cacheInvalidatePattern = async (pattern) => {
  const client = exports.getRedisClient();
  if (!client) return false;

  try {
    const keys = await client.keys(pattern);
    if (keys.length > 0) {
      await client.del(...keys);
    }
    return true;
  } catch (err) {
    logger.error('Redis pattern delete error', { pattern, error: err.message });
    return false;
  }
};

module.exports = {
  getRedisClient: exports.getRedisClient,
  cacheGet: exports.cacheGet,
  cacheSet: exports.cacheSet,
  cacheDel: exports.cacheDel,
  cacheInvalidatePattern: exports.cacheInvalidatePattern,
};
