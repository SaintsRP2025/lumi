import { Queue, Worker, QueueEvents } from 'bullmq';
import Redis from 'ioredis';
import { config } from '@lumi/config';
import { createLogger } from './logger';
import { QUEUE_NAMES } from '@lumi/shared';
import type { TranscriptJobData, LevelCardJobData, ModerationJobData } from '@lumi/shared';

const logger = createLogger('queue');

export class QueueManager {
  private redis: Redis;
  private queues = new Map<string, Queue>();
  private workers = new Map<string, Worker>();
  private queueEvents = new Map<string, QueueEvents>();

  constructor() {
    this.redis = new Redis(config.redis.url, {
      maxRetriesPerRequest: 3,
      retryDelayOnFailover: 100,
      enableReadyCheck: false,
      lazyConnect: true,
    });
  }

  async connect(): Promise<void> {
    try {
      logger.info('🔗 Connecting to Redis...');
      await this.redis.ping();
      
      // Initialize queues
      this.initializeQueues();
      
      logger.info('✅ Queue manager connected');
    } catch (error) {
      logger.error({ error }, '❌ Failed to connect to Redis');
      throw error;
    }
  }

  async disconnect(): Promise<void> {
    logger.info('🔌 Disconnecting queue manager...');

    try {
      // Close all workers
      for (const [name, worker] of this.workers) {
        logger.debug({ queue: name }, 'Closing worker...');
        await worker.close();
      }

      // Close all queue events
      for (const [name, events] of this.queueEvents) {
        logger.debug({ queue: name }, 'Closing queue events...');
        await events.close();
      }

      // Close all queues
      for (const [name, queue] of this.queues) {
        logger.debug({ queue: name }, 'Closing queue...');
        await queue.close();
      }

      // Disconnect Redis
      this.redis.disconnect();

      logger.info('✅ Queue manager disconnected');
    } catch (error) {
      logger.error({ error }, '❌ Error disconnecting queue manager');
      throw error;
    }
  }

  private initializeQueues(): void {
    // Create queues
    for (const queueName of Object.values(QUEUE_NAMES)) {
      const queue = new Queue(queueName, {
        connection: this.redis,
        defaultJobOptions: {
          removeOnComplete: 10,
          removeOnFail: 5,
          attempts: 3,
          backoff: {
            type: 'exponential',
            delay: 2000,
          },
        },
      });

      const events = new QueueEvents(queueName, { connection: this.redis });

      // Log queue events
      events.on('completed', ({ jobId }) => {
        logger.debug({ queue: queueName, jobId }, 'Job completed');
      });

      events.on('failed', ({ jobId, failedReason }) => {
        logger.warn({ queue: queueName, jobId, failedReason }, 'Job failed');
      });

      events.on('stalled', ({ jobId }) => {
        logger.warn({ queue: queueName, jobId }, 'Job stalled');
      });

      this.queues.set(queueName, queue);
      this.queueEvents.set(queueName, events);
    }

    logger.info({ queues: Object.values(QUEUE_NAMES) }, '📋 Queues initialized');
  }

  /**
   * Get a queue by name
   */
  getQueue(name: string): Queue | undefined {
    return this.queues.get(name);
  }

  /**
   * Add a job to a queue
   */
  async addJob<T = any>(
    queueName: string,
    jobName: string,
    data: T,
    options?: {
      delay?: number;
      priority?: number;
      attempts?: number;
    }
  ): Promise<void> {
    const queue = this.queues.get(queueName);
    if (!queue) {
      throw new Error(`Queue "${queueName}" not found`);
    }

    await queue.add(jobName, data, {
      delay: options?.delay,
      priority: options?.priority,
      attempts: options?.attempts,
    });

    logger.debug({ queue: queueName, job: jobName, data }, 'Job added to queue');
  }

  /**
   * Add a transcript generation job
   */
  async addTranscriptJob(data: TranscriptJobData, options?: { delay?: number }): Promise<void> {
    await this.addJob(QUEUE_NAMES.TRANSCRIPTS, 'generate-transcript', data, {
      priority: 75,
      ...options,
    });
  }

  /**
   * Add a level card generation job
   */
  async addLevelCardJob(data: LevelCardJobData, options?: { delay?: number }): Promise<void> {
    await this.addJob(QUEUE_NAMES.LEVELING, 'generate-level-card', data, {
      priority: 50,
      ...options,
    });
  }

  /**
   * Add a moderation action job
   */
  async addModerationJob(data: ModerationJobData, options?: { delay?: number }): Promise<void> {
    await this.addJob(QUEUE_NAMES.MODERATION, 'process-moderation', data, {
      priority: 90,
      ...options,
    });
  }

  /**
   * Get queue statistics
   */
  async getQueueStats(queueName: string) {
    const queue = this.queues.get(queueName);
    if (!queue) {
      throw new Error(`Queue "${queueName}" not found`);
    }

    const [waiting, active, completed, failed, delayed] = await Promise.all([
      queue.getWaiting(),
      queue.getActive(),
      queue.getCompleted(),
      queue.getFailed(),
      queue.getDelayed(),
    ]);

    return {
      waiting: waiting.length,
      active: active.length,
      completed: completed.length,
      failed: failed.length,
      delayed: delayed.length,
    };
  }

  /**
   * Get all queue statistics
   */
  async getAllQueueStats() {
    const stats: Record<string, any> = {};
    
    for (const queueName of this.queues.keys()) {
      stats[queueName] = await this.getQueueStats(queueName);
    }
    
    return stats;
  }
}
