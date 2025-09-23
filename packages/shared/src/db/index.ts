import { PrismaClient } from '@prisma/client';
import pino from 'pino';

// Create logger
const logger = pino({
  name: 'prisma',
  level: process.env.LOG_LEVEL || 'info',
});

// Global is used here to maintain a cached connection across hot reloads in development
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

// Create Prisma client with logging and error handling
export const prisma = globalForPrisma.prisma ?? new PrismaClient({
  log: [
    { level: 'query', emit: 'event' },
    { level: 'error', emit: 'event' },
    { level: 'info', emit: 'event' },
    { level: 'warn', emit: 'event' },
  ],
  errorFormat: 'pretty',
});

// Log Prisma events
prisma.$on('query', (e) => {
  logger.debug({
    query: e.query,
    params: e.params,
    duration: e.duration,
  }, 'Database query executed');
});

prisma.$on('error', (e) => {
  logger.error({
    target: e.target,
    message: e.message,
  }, 'Database error occurred');
});

prisma.$on('info', (e) => {
  logger.info({
    target: e.target,
    message: e.message,
  }, 'Database info');
});

prisma.$on('warn', (e) => {
  logger.warn({
    target: e.target,
    message: e.message,
  }, 'Database warning');
});

// Cache the Prisma client in development
if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}

// Graceful shutdown
const gracefulShutdown = async () => {
  logger.info('Disconnecting from database...');
  await prisma.$disconnect();
  logger.info('Database disconnected');
};

process.on('SIGINT', gracefulShutdown);
process.on('SIGTERM', gracefulShutdown);

export default prisma;

// Export commonly used functions
export * from '@prisma/client';
