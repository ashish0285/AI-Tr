require('dotenv').config();
const app = require('./app');
const { connectDB } = require('./config/db');
const { getRedisClient } = require('./utils/redis');
const logger = require('./utils/logger');

const PORT = process.env.PORT || 3001;

const start = async () => {
  try {
    await connectDB();
    await getRedisClient().connect().catch(() => {}); // lazy connect
    app.listen(PORT, () => logger.info(`Auth service running on port ${PORT}`));
  } catch (err) {
    logger.error('Failed to start auth service', { error: err.message });
    process.exit(1);
  }
};

start();
