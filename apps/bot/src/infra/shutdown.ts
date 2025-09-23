import { createLogger } from './logger';

const logger = createLogger('shutdown');

type ShutdownHandler = () => Promise<void> | void;

const shutdownHandlers: ShutdownHandler[] = [];

/**
 * Register a graceful shutdown handler
 */
export function gracefulShutdown(handler: ShutdownHandler): void {
  shutdownHandlers.push(handler);
}

/**
 * Execute all shutdown handlers
 */
async function executeShutdown(signal: string): Promise<void> {
  logger.info({ signal }, '🛑 Received shutdown signal, starting graceful shutdown...');

  try {
    // Execute all handlers in parallel with timeout
    const shutdownPromises = shutdownHandlers.map(async (handler, index) => {
      try {
        await handler();
        logger.debug({ index }, '✅ Shutdown handler completed');
      } catch (error) {
        logger.error({ error, index }, '❌ Shutdown handler failed');
      }
    });

    // Wait for all handlers with timeout
    await Promise.race([
      Promise.all(shutdownPromises),
      new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Shutdown timeout')), 10000)
      ),
    ]);

    logger.info('✅ Graceful shutdown completed');
    process.exit(0);
  } catch (error) {
    logger.error({ error }, '❌ Forced shutdown due to timeout or error');
    process.exit(1);
  }
}

// Register signal handlers
process.on('SIGINT', () => executeShutdown('SIGINT'));
process.on('SIGTERM', () => executeShutdown('SIGTERM'));

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  logger.fatal({ error }, '💥 Uncaught exception');
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  logger.fatal({ reason, promise }, '💥 Unhandled rejection');
  process.exit(1);
});
