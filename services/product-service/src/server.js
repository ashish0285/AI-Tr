require('dotenv').config();
const app = require('./app');
const { connectDB } = require('./config/db');

const PORT = process.env.PORT || 3003;
connectDB()
  .then(() => app.listen(PORT, () => console.log(`Product service running on port ${PORT}`)))
  .catch((err) => { console.error(err); process.exit(1); });
