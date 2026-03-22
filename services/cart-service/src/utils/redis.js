const Redis = require('ioredis');

let client = null;

const getRedisClient = () => {
  if (!client) {
    client = new Redis(process.env.REDIS_URL || 'redis://localhost:6379', {
      retryStrategy: (times) => Math.min(times * 50, 2000),
      lazyConnect: true,
    });
  }
  return client;
};

module.exports = { getRedisClient };
