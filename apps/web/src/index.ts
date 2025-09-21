import { config } from '@lumi/config';
import { createLogger } from './infra/logger';
import { WebServer } from './server';
import { gracefulShutdown } from './infra/shutdown';

const logger = createLogger('main');

async function main() {
  try {
    logger.info('🌐 Starting Lumi Web Dashboard...');
    
    // Create and start the web server
    const server = new WebServer();
    await server.start();
    
    // Setup graceful shutdown
    gracefulShutdown(() => server.stop());
    
    logger.info({ port: config.web.port }, '✅ Web server started successfully!');
  } catch (error) {
    logger.error({ error }, '❌ Failed to start web server');
    process.exit(1);
  }
}

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  logger.error({ error }, '💥 Uncaught exception');
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error({ reason, promise }, '💥 Unhandled rejection');
  process.exit(1);
});

main();
