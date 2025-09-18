/**
 * API routes index
 */

import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import guildsRouter from './guilds.js';
import ticketsRouter from './tickets.js';
import settingsRouter from './settings.js';

const router = Router();

// API middleware
router.use(requireAuth);

// Add JSON response helpers
router.use((req, res, next) => {
  res.success = (data: any, message?: string) => {
    res.json({
      success: true,
      data,
      message,
      timestamp: new Date().toISOString(),
    });
  };

  res.error = (message: string, code?: string, status = 400) => {
    res.status(status).json({
      success: false,
      error: {
        message,
        code,
      },
      timestamp: new Date().toISOString(),
    });
  };

  next();
});

// Mount sub-routers
router.use('/guilds', guildsRouter);
router.use('/tickets', ticketsRouter);
router.use('/settings', settingsRouter);

// API documentation endpoint
router.get('/', (req, res) => {
  res.json({
    name: 'Lumi Bot API',
    version: '1.0.0',
    endpoints: {
      guilds: '/api/guilds',
      tickets: '/api/tickets',
      settings: '/api/settings',
    },
    documentation: '/docs',
  });
});

export default router;
