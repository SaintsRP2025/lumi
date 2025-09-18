import { PrismaClient } from '@prisma/client';
import { env, isDevelopment } from './env.js';

/**
 * Global variable to store the Prisma client instance
 * This prevents multiple instances in development due to hot reloading
 */
declare global {
  // eslint-disable-next-line no-var
  var __prisma: PrismaClient | undefined;
}

/**
 * Create a new Prisma client with optimized configuration
 */
function createPrismaClient() {
  return new PrismaClient({
    datasources: {
      db: {
        url: env.DATABASE_URL,
      },
    },
    log: isDevelopment
      ? ['query', 'info', 'warn', 'error']
      : ['warn', 'error'],
    errorFormat: 'pretty',
  });
}

/**
 * Prisma client instance
 * In development, reuse the global instance to prevent multiple connections
 * In production, create a new instance
 */
export const prisma = globalThis.__prisma ?? createPrismaClient();

// Store the instance globally in development
if (isDevelopment) {
  globalThis.__prisma = prisma;
}

/**
 * Disconnect from the database
 * Should be called when the application is shutting down
 */
export async function disconnectPrisma() {
  await prisma.$disconnect();
}

/**
 * Connect to the database and run health check
 */
export async function connectPrisma() {
  try {
    await prisma.$connect();
    await prisma.$queryRaw`SELECT 1`;
    console.log('Database connected successfully');
  } catch (error) {
    console.error('Database connection failed:', error);
    throw error;
  }
}

/**
 * Health check for the database connection
 */
export async function checkDatabaseHealth() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return true;
  } catch {
    return false;
  }
}

/**
 * Database transaction helper
 */
export async function withTransaction<T>(
  fn: (prisma: PrismaClient) => Promise<T>
): Promise<T> {
  return prisma.$transaction(fn);
}

/**
 * Cleanup function for graceful shutdown
 */
export async function cleanup() {
  console.log('Disconnecting from database...');
  await disconnectPrisma();
  console.log('Database disconnected');
}

// Handle process signals for cleanup
if (typeof process !== 'undefined') {
  process.on('SIGINT', cleanup);
  process.on('SIGTERM', cleanup);
  process.on('beforeExit', cleanup);
}
