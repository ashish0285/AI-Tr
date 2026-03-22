const { Sequelize } = require('sequelize');

const sequelize = new Sequelize(
  process.env.DB_NAME || 'ecommerce',
  process.env.DB_USER || 'postgres',
  process.env.DB_PASSWORD || 'postgres',
  {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT) || 5432,
    dialect: 'postgres',
    logging: false,
    pool: { max: 10, min: 0, acquire: 30000, idle: 10000 },
  }
);

const connectDB = async (retries = 12, delay = 10000) => {
  for (let i = 0; i < retries; i++) {
    try {
      await sequelize.authenticate();
      // Database schema is initialized via init.sql; skipping sync.
      console.log('PostgreSQL connected');
      return;
    } catch (err) {
      if (i === retries - 1) {
        console.error('Max DB connection retries reached. Exiting.');
        process.exit(1);
      }
      console.warn(`DB connection attempt ${i + 1} failed. Retrying in ${delay}ms...`);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
};

module.exports = { sequelize, connectDB };
