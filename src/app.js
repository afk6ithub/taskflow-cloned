const express = require('express');
const cors = require('cors');
const path = require('node:path');
const { getDb } = require('./db');
const authRoutes = require('./routes/authRoutes');
const taskRoutes = require('./routes/taskRoutes');

function createApp(dbPath) {
  const app = express();

  // Initialize database
  const db = getDb(dbPath);
  app.set('db', db);

  // CORS configuration — restrict origins in production
  const corsOrigin = process.env.CORS_ORIGIN || (process.env.NODE_ENV === 'production' ? false : true);
  app.use(cors({ origin: corsOrigin }));
  app.use(express.json());

  // Serve static files
  app.use(express.static(path.join(__dirname, '..', 'public')));

  // API Routes
  app.use('/api/auth', authRoutes);
  app.use('/api/tasks', taskRoutes);

  // Health check
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // SPA fallback — serve index.html for non-API routes
  app.get('*', (req, res) => {
    if (!req.path.startsWith('/api')) {
      res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
    }
  });

  return app;
}

module.exports = createApp;

