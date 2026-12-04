require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { initDb, pool } = require('./db');

const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const leadRoutes = require('./routes/leads');

const app = express();
const PORT = process.env.PORT || 4001;

app.use(cors());
app.use(express.json());

// Ensure schema & seed run once per serverless cold start
app.use(async (_req, _res, next) => {
  try {
    await initDb();
    next();
  } catch (err) {
    next(err);
  }
});

app.get('/', (_req, res) => {
  res.json({ status: 'ok', service: 'agency-crm-api' });
});

app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', service: 'agency-crm-api', db: 'postgres' });
  } catch (err) {
    res.status(500).json({ status: 'error', error: err.message });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/leads', leadRoutes);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

if (require.main === module) {
  initDb()
    .then(() => {
      app.listen(PORT, () => {
        console.log(`Agency CRM backend (PostgreSQL) running on http://localhost:${PORT}`);
      });
    })
    .catch((err) => {
      console.error('Failed to initialize PostgreSQL database:', err.message);
      process.exit(1);
    });
}

module.exports = app;
