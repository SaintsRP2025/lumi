/**
 * Lumi Worker - Background job processor
 */

import { Worker } from 'bullmq';
import { env, connectPrisma, cleanup, QUEUE_CONFIG } from '@lumi/config';
import { logger } from '@lumi/shared';
import { createRedisClient } from './services/redis.js';
import { TicketProcessor } from './processors/TicketProcessor.js';
import { ModerationProcessor } from './processors/ModerationProcessor.js';
import { TranscriptProcessor } from './processors/TranscriptProcessor.js';
import { NotificationProcessor } from './processors/NotificationProcessor.js';
import { AnalyticsProcessor } from './processors/AnalyticsProcessor.js';

/**
 * Worker instances
 */
const workers: Worker[] = [];

/**
 * Start the worker
 */
async function start(): Promise<void> {
  try {
    logger.info('Starting Lumi Worker...');

    // Connect to external services
    await connectPrisma();
    const redis = createRedisClient();
    await redis.ping();
    logger.info('Connected to Redis');

    // Create processors
    const ticketProcessor = new TicketProcessor();
    const moderationProcessor = new ModerationProcessor();
    const transcriptProcessor = new TranscriptProcessor();
    const notificationProcessor = new NotificationProcessor();
    const analyticsProcessor = new AnalyticsProcessor();

    // Create workers
    const ticketWorker = new Worker(
      QUEUE_CONFIG.NAMES.TICKETS,
      async (job) => await ticketProcessor.process(job),
      {
        connection: redis,
        concurrency: env.WORKER_CONCURRENCY,
        limiter: { max: 10, duration: 1000 },
      }
    );

    const moderationWorker = new Worker(
      QUEUE_CONFIG.NAMES.MODERATION,
      async (job) => await moderationProcessor.process(job),
      {
        connection: redis,
        concurrency: env.WORKER_CONCURRENCY,
        limiter: { max: 10, duration: 1000 },
      }
    );

    const transcriptWorker = new Worker(
      QUEUE_CONFIG.NAMES.TRANSCRIPTS,
      async (job) => await transcriptProcessor.process(job),
      {
        connection: redis,
        concurrency: Math.min(env.WORKER_CONCURRENCY, 2), // Limit for resource-intensive tasks
        limiter: { max: 5, duration: 1000 },
      }
    );

    const notificationWorker = new Worker(
      QUEUE_CONFIG.NAMES.NOTIFICATIONS,
      async (job) => await notificationProcessor.process(job),
      {
        connection: redis,
        concurrency: env.WORKER_CONCURRENCY,
        limiter: { max: 20, duration: 1000 },
      }
    );

    const analyticsWorker = new Worker(
      QUEUE_CONFIG.NAMES.ANALYTICS,
      async (job) => await analyticsProcessor.process(job),
      {
        connection: redis,
        concurrency: Math.min(env.WORKER_CONCURRENCY, 3),
        limiter: { max: 5, duration: 1000 },
      }
    );

    workers.push(ticketWorker, moderationWorker, transcriptWorker, notificationWorker, analyticsWorker);

    // Add event listeners for all workers
    workers.forEach((worker, index) => {
      const queueNames = [
        QUEUE_CONFIG.NAMES.TICKETS,
        QUEUE_CONFIG.NAMES.MODERATION,
        QUEUE_CONFIG.NAMES.TRANSCRIPTS,
        QUEUE_CONFIG.NAMES.NOTIFICATIONS,
        QUEUE_CONFIG.NAMES.ANALYTICS,
      ];

      const queueName = queueNames[index];

      worker.on('ready', () => {
        logger.info(`Worker ready: ${queueName}`);
      });

      worker.on('error', (error) => {
        logger.error(`Worker error: ${queueName}`, error);
      });

      worker.on('failed', (job, error) => {
        logger.error(`Job failed: ${queueName}`, error, {
          jobId: job?.id,
          jobName: job?.name,
        });
      });

      worker.on('completed', (job, result) => {
        logger.debug(`Job completed: ${queueName}`, {
          jobId: job.id,
          jobName: job.name,
          result,
        });
      });

      worker.on('stalled', (jobId) => {
        logger.warn(`Job stalled: ${queueName}`, { jobId });
      });
    });

    // Graceful shutdown handlers
    const gracefulShutdown = async (signal: string) => {
      logger.info(`Received ${signal}, shutting down worker gracefully...`);
      
      try {
        // Close all workers
        await Promise.all(workers.map(worker => worker.close()));
        
        // Cleanup services
        await redis.quit();
        await cleanup();
        
        logger.info('Worker shutdown completed');
        process.exit(0);
      } catch (error) {
        logger.error('Error during worker shutdown', error as Error);
        process.exit(1);
      }
    };

    process.on('SIGINT', () => gracefulShutdown('SIGINT'));
    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

    // Handle uncaught errors
    process.on('unhandledRejection', (reason, promise) => {
      logger.error('Unhandled promise rejection in worker', reason as Error, {
        promise: promise.toString(),
      });
    });

    process.on('uncaughtException', (error) => {
      logger.error('Uncaught exception in worker', error);
      process.exit(1);
    });

    logger.info(`Lumi Worker started with ${workers.length} workers`);

  } catch (error) {
    logger.error('Failed to start worker', error as Error);
    process.exit(1);
  }
}

// Start the worker
start();
