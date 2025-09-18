/**
 * Lumi Web Dashboard - Main entry point
 */

import express from 'express';
import { env, connectPrisma, cleanup } from '@lumi/config';
import { logger } from '@lumi/shared';
import { createApp } from './app.js';
import { createRedisClient } from './services/redis.js';

/**
 * Start the web server
 */
async function start(): Promise<void> {
  try {
    logger.info('Starting Lumi Web Dashboard...');

    // Connect to external services
    await connectPrisma();
    const redis = createRedisClient();
    await redis.ping();
    logger.info('Connected to Redis');

    // Create Express app
    const app = await createApp(redis);

    // Start server
    const server = app.listen(env.WEB_PORT, () => {
      logger.info(`Web dashboard running on port ${env.WEB_PORT}`);
    });

    // Graceful shutdown
    const gracefulShutdown = async (signal: string) => {
      logger.info(`Received ${signal}, shutting down gracefully...`);
      
      try {
        // Stop accepting new requests
        server.close(() => {
          logger.info('HTTP server closed');
        });
        
        // Cleanup services
        await redis.quit();
        await cleanup();
        
        logger.info('Graceful shutdown completed');
        process.exit(0);
      } catch (error) {
        logger.error('Error during shutdown', error as Error);
        process.exit(1);
      }
    };

    process.on('SIGINT', () => gracefulShutdown('SIGINT'));
    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

    // Handle uncaught errors
    process.on('unhandledRejection', (reason, promise) => {
      logger.error('Unhandled promise rejection', reason as Error, {
        promise: promise.toString(),
      });
    });

    process.on('uncaughtException', (error) => {
      logger.error('Uncaught exception', error);
      process.exit(1);
    });

  } catch (error) {
    logger.error('Failed to start web dashboard', error as Error);
    process.exit(1);
  }
}

// Start the server
start();
