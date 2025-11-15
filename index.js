/**
 * Main API Server
 * Runs Service 1 (Ingestion API) and Service 3 (Reporting API)
 */

import express from 'express';
import dotenv from 'dotenv';
import { initializeDatabase } from './config/database.js';
import eventRoutes from './routes/event.routes.js';
import statsRoutes from './routes/stats.routes.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'analytics-api' });
});

// Routes
app.use('/', eventRoutes);
app.use('/', statsRoutes);

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    success: false,
    message: 'Internal server error',
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Endpoint not found',
  });
});

// Initialize database and start server
initializeDatabase()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Analytics API server running on port ${PORT}`);
      console.log(`Ingestion endpoint: POST http://localhost:${PORT}/event`);
      console.log(`Reporting endpoint: GET http://localhost:${PORT}/stats`);
    });
  })
  .catch((error) => {
    console.error('Failed to start server:', error);
    process.exit(1);
  });
