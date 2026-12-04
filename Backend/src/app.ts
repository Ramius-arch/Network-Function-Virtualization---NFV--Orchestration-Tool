import express from 'express';
import helmet from 'helmet';
import cors from 'cors';

import api from './routes/api.js';
import auth from './routes/auth.js';
import authMiddleware from './middleware/authMiddleware.js';
import errorMiddleware from './middleware/errorMiddleware.js';
import { createRateLimiter } from './middleware/rateLimitMiddleware.js';
import { getCorsOrigins } from './config/env.js';

const app = express();

// Security & Parsing Middleware
app.use(helmet());
app.use(cors({ origin: getCorsOrigins() }));
app.use(express.json({ limit: '100kb' }));

const authLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, maxRequests: 50 });
const apiLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, maxRequests: 300 });

// Health Check
app.get('/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    mode: process.env.MOCK_DATA === 'true' ? 'mock' : 'live',
    timestamp: new Date().toISOString(),
  });
});

app.get('/', (_req, res) => {
  res.send('Atomic NFV Orchestration API is running.');
});

// Routes
app.use('/auth', authLimiter, auth);
app.use('/api', apiLimiter, authMiddleware, api);

// Error handling middleware (must be registered last)
app.use(errorMiddleware);

export default app;
