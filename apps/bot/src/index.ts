import { config } from '@lumi/config';
import { createLogger } from './infra/logger';
import { Bot } from './bot';
import { gracefulShutdown } from './infra/shutdown';

const logger = createLogger('main');

async function main() {
  try {
    logger.info('🚀 Starting Lumi Discord Bot...');
    
    // Create and start the bot
    const bot = new Bot();
    await bot.start();
    
    // Setup graceful shutdown
    gracefulShutdown(() => bot.stop());
    
    logger.info('✅ Bot started successfully!');
  } catch (error) {
    logger.error({ error }, '❌ Failed to start bot');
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
