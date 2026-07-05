const express = require('express');
const cors = require('cors');

const superadminRoutes = require('./routes/superadmin');
const orgadminRoutes = require('./routes/orgadmin');
const userRoutes = require('./routes/user');

function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} ${req.method} ${req.originalUrl}`);
    next();
  });

  app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

  app.use('/api/superadmin', superadminRoutes);
  app.use('/api/orgadmin', orgadminRoutes);
  app.use('/api/public', userRoutes);

  app.use((req, res) => {
    res.status(404).json({ error: 'Route not found' });
  });

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}

module.exports = createApp;
