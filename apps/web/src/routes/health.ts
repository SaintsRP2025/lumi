/**
 * Health check routes
 */

import { Router } from 'express';
import { prisma } from '@lumi/config';
import { logger } from '@lumi/shared';

const router = Router();

/**
 * Basic health check
 */
router.get('/', async (req, res) => {
  const startTime = Date.now();
  
  try {
    // Check database connection
    await prisma.$queryRaw`SELECT 1`;
    
    const responseTime = Date.now() - startTime;
    
    res.json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      responseTime,
      version: process.env.npm_package_version || '1.0.0',
      environment: process.env.NODE_ENV || 'development',
    });
  } catch (error) {
    logger.error('Health check failed', error as Error);
    
    res.status(503).json({
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      error: 'Database connection failed',
    });
  }
});

/**
 * Detailed health check with component status
 */
router.get('/detailed', async (req, res) => {
  const startTime = Date.now();
  const checks: Record<string, any> = {};
  
  // Database check
  try {
    const dbStart = Date.now();
    await prisma.$queryRaw`SELECT 1`;
    checks.database = {
      status: 'healthy',
      responseTime: Date.now() - dbStart,
    };
  } catch (error) {
    checks.database = {
      status: 'unhealthy',
      error: (error as Error).message,
    };
  }

  // Memory usage
  const memoryUsage = process.memoryUsage();
  checks.memory = {
    status: 'healthy',
    usage: {
      heapUsed: Math.round(memoryUsage.heapUsed / 1024 / 1024),
      heapTotal: Math.round(memoryUsage.heapTotal / 1024 / 1024),
      rss: Math.round(memoryUsage.rss / 1024 / 1024),
    },
    unit: 'MB',
  };

  // Overall status
  const allHealthy = Object.values(checks).every(check => check.status === 'healthy');
  const status = allHealthy ? 'healthy' : 'degraded';
  const httpStatus = allHealthy ? 200 : 503;

  res.status(httpStatus).json({
    status,
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    responseTime: Date.now() - startTime,
    version: process.env.npm_package_version || '1.0.0',
    environment: process.env.NODE_ENV || 'development',
    checks,
  });
});

/**
 * Liveness probe (minimal check)
 */
router.get('/live', (req, res) => {
  res.status(200).send('OK');
});

/**
 * Readiness probe (includes dependencies)
 */
router.get('/ready', async (req, res) => {
  try {
    // Quick database check
    await prisma.$queryRaw`SELECT 1`;
    res.status(200).send('Ready');
  } catch (error) {
    res.status(503).send('Not Ready');
  }
});

export default router;
