/**
 * Queue management for background jobs
 */

import { Queue, Worker, Job } from 'bullmq';
import type { Redis } from 'ioredis';
import { env, QUEUE_CONFIG } from '@lumi/config';
import { logger } from '@lumi/shared';
import type { JobData, JobOptions } from '@lumi/shared';

/**
 * Queue manager for handling background jobs
 */
export class QueueManager {
  private redis: Redis;
  private queues = new Map<string, Queue>();
  private workers = new Map<string, Worker>();

  constructor(redis: Redis) {
    this.redis = redis;
  }

  /**
   * Initialize queues and workers
   */
  async initialize(): Promise<void> {
    try {
      // Create queues
      this.createQueue(QUEUE_CONFIG.NAMES.TICKETS);
      this.createQueue(QUEUE_CONFIG.NAMES.MODERATION);
      this.createQueue(QUEUE_CONFIG.NAMES.TRANSCRIPTS);
      this.createQueue(QUEUE_CONFIG.NAMES.NOTIFICATIONS);
      this.createQueue(QUEUE_CONFIG.NAMES.ANALYTICS);

      // Create workers
      this.createWorker(QUEUE_CONFIG.NAMES.TICKETS, this.processTicketJob.bind(this));
      this.createWorker(QUEUE_CONFIG.NAMES.MODERATION, this.processModerationJob.bind(this));
      this.createWorker(QUEUE_CONFIG.NAMES.TRANSCRIPTS, this.processTranscriptJob.bind(this));
      this.createWorker(QUEUE_CONFIG.NAMES.NOTIFICATIONS, this.processNotificationJob.bind(this));
      this.createWorker(QUEUE_CONFIG.NAMES.ANALYTICS, this.processAnalyticsJob.bind(this));

      logger.info('📋 Queue manager initialized', {
        queues: this.queues.size,
        workers: this.workers.size,
      });
    } catch (error) {
      logger.error('Failed to initialize queue manager', error as Error);
      throw error;
    }
  }

  /**
   * Create a queue
   */
  private createQueue(name: string): Queue {
    const queue = new Queue(name, {
      connection: this.redis,
      defaultJobOptions: {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: QUEUE_CONFIG.DELAYS.RETRY_BASE,
        },
        removeOnComplete: 50,
        removeOnFail: 20,
      },
    });

    // Add event listeners
    queue.on('error', (error) => {
      logger.error('Queue error', error, { queue: name });
    });

    queue.on('waiting', (job) => {
      logger.debug('Job waiting', { queue: name, job: job.id });
    });

    queue.on('active', (job) => {
      logger.debug('Job active', { queue: name, job: job.id });
    });

    queue.on('completed', (job, result) => {
      logger.debug('Job completed', { queue: name, job: job.id, result });
    });

    queue.on('failed', (job, error) => {
      logger.error('Job failed', error, { 
        queue: name, 
        job: job?.id, 
        attempts: job?.attemptsMade 
      });
    });

    this.queues.set(name, queue);
    return queue;
  }

  /**
   * Create a worker
   */
  private createWorker(name: string, processor: (job: Job) => Promise<unknown>): Worker {
    const worker = new Worker(name, processor, {
      connection: this.redis,
      concurrency: env.WORKER_CONCURRENCY,
      limiter: {
        max: 10,
        duration: 1000,
      },
    });

    // Add event listeners
    worker.on('error', (error) => {
      logger.error('Worker error', error, { worker: name });
    });

    worker.on('ready', () => {
      logger.info('Worker ready', { worker: name });
    });

    worker.on('closing', () => {
      logger.info('Worker closing', { worker: name });
    });

    this.workers.set(name, worker);
    return worker;
  }

  /**
   * Add a job to a queue
   */
  async addJob<T extends keyof JobData>(
    queueName: T,
    jobName: string,
    data: JobData[T],
    options: JobOptions = {}
  ): Promise<Job | null> {
    try {
      const queue = this.queues.get(queueName);
      if (!queue) {
        logger.error('Queue not found', new Error('Queue not found'), { queue: queueName });
        return null;
      }

      const job = await queue.add(jobName, data, {
        priority: options.priority || QUEUE_CONFIG.PRIORITIES.NORMAL,
        delay: options.delay,
        attempts: options.attempts || 3,
        removeOnComplete: options.removeOnComplete || 50,
        removeOnFail: options.removeOnFail || 20,
      });

      logger.debug('Job added', { 
        queue: queueName, 
        job: job.id, 
        name: jobName 
      });

      return job;
    } catch (error) {
      logger.error('Failed to add job', error as Error, { 
        queue: queueName, 
        jobName, 
        data 
      });
      return null;
    }
  }

  /**
   * Process ticket-related jobs
   */
  private async processTicketJob(job: Job): Promise<unknown> {
    const { name, data } = job;

    switch (name) {
      case 'createTicket':
        return this.handleCreateTicket(data);
      
      case 'closeTicket':
        return this.handleCloseTicket(data);
      
      case 'sendReminder':
        return this.handleTicketReminder(data);
      
      default:
        throw new Error(`Unknown ticket job: ${name}`);
    }
  }

  /**
   * Process moderation-related jobs
   */
  private async processModerationJob(job: Job): Promise<unknown> {
    const { name, data } = job;

    switch (name) {
      case 'executeAction':
        return this.handleModerationAction(data);
      
      case 'expireTempAction':
        return this.handleExpireTempAction(data);
      
      case 'processAutoMod':
        return this.handleAutoModAction(data);
      
      default:
        throw new Error(`Unknown moderation job: ${name}`);
    }
  }

  /**
   * Process transcript generation jobs
   */
  private async processTranscriptJob(job: Job): Promise<unknown> {
    const { name, data } = job;

    switch (name) {
      case 'generateTranscript':
        return this.handleGenerateTranscript(data);
      
      case 'cleanupTranscripts':
        return this.handleCleanupTranscripts(data);
      
      default:
        throw new Error(`Unknown transcript job: ${name}`);
    }
  }

  /**
   * Process notification jobs
   */
  private async processNotificationJob(job: Job): Promise<unknown> {
    const { name, data } = job;

    switch (name) {
      case 'sendNotification':
        return this.handleSendNotification(data);
      
      case 'sendBulkNotification':
        return this.handleSendBulkNotification(data);
      
      default:
        throw new Error(`Unknown notification job: ${name}`);
    }
  }

  /**
   * Process analytics jobs
   */
  private async processAnalyticsJob(job: Job): Promise<unknown> {
    const { name, data } = job;

    switch (name) {
      case 'updateStats':
        return this.handleUpdateStats(data);
      
      case 'generateReport':
        return this.handleGenerateReport(data);
      
      default:
        throw new Error(`Unknown analytics job: ${name}`);
    }
  }

  // Job handlers (to be implemented in dedicated services)
  private async handleCreateTicket(data: unknown): Promise<unknown> {
    logger.info('Processing create ticket job', { data });
    // TODO: Implement ticket creation logic
    return { success: true };
  }

  private async handleCloseTicket(data: unknown): Promise<unknown> {
    logger.info('Processing close ticket job', { data });
    // TODO: Implement ticket closing logic
    return { success: true };
  }

  private async handleTicketReminder(data: unknown): Promise<unknown> {
    logger.info('Processing ticket reminder job', { data });
    // TODO: Implement reminder logic
    return { success: true };
  }

  private async handleModerationAction(data: unknown): Promise<unknown> {
    logger.info('Processing moderation action job', { data });
    // TODO: Implement moderation action logic
    return { success: true };
  }

  private async handleExpireTempAction(data: unknown): Promise<unknown> {
    logger.info('Processing expire temp action job', { data });
    // TODO: Implement temp action expiry logic
    return { success: true };
  }

  private async handleAutoModAction(data: unknown): Promise<unknown> {
    logger.info('Processing automod action job', { data });
    // TODO: Implement automod action logic
    return { success: true };
  }

  private async handleGenerateTranscript(data: unknown): Promise<unknown> {
    logger.info('Processing generate transcript job', { data });
    // TODO: Implement transcript generation logic
    return { success: true };
  }

  private async handleCleanupTranscripts(data: unknown): Promise<unknown> {
    logger.info('Processing cleanup transcripts job', { data });
    // TODO: Implement transcript cleanup logic
    return { success: true };
  }

  private async handleSendNotification(data: unknown): Promise<unknown> {
    logger.info('Processing send notification job', { data });
    // TODO: Implement notification sending logic
    return { success: true };
  }

  private async handleSendBulkNotification(data: unknown): Promise<unknown> {
    logger.info('Processing send bulk notification job', { data });
    // TODO: Implement bulk notification logic
    return { success: true };
  }

  private async handleUpdateStats(data: unknown): Promise<unknown> {
    logger.info('Processing update stats job', { data });
    // TODO: Implement stats update logic
    return { success: true };
  }

  private async handleGenerateReport(data: unknown): Promise<unknown> {
    logger.info('Processing generate report job', { data });
    // TODO: Implement report generation logic
    return { success: true };
  }

  /**
   * Get queue statistics
   */
  async getQueueStats(queueName: string): Promise<{
    waiting: number;
    active: number;
    completed: number;
    failed: number;
    delayed: number;
  } | null> {
    const queue = this.queues.get(queueName);
    if (!queue) return null;

    return {
      waiting: await queue.getWaiting().then(jobs => jobs.length),
      active: await queue.getActive().then(jobs => jobs.length),
      completed: await queue.getCompleted().then(jobs => jobs.length),
      failed: await queue.getFailed().then(jobs => jobs.length),
      delayed: await queue.getDelayed().then(jobs => jobs.length),
    };
  }

  /**
   * Clean up completed and failed jobs
   */
  async cleanupJobs(queueName: string, grace: number = 24 * 60 * 60 * 1000): Promise<void> {
    const queue = this.queues.get(queueName);
    if (!queue) return;

    await queue.clean(grace, 100, 'completed');
    await queue.clean(grace, 50, 'failed');
  }

  /**
   * Close all queues and workers
   */
  async close(): Promise<void> {
    logger.info('🔄 Closing queue manager...');

    // Close workers first
    for (const [name, worker] of this.workers) {
      try {
        await worker.close();
        logger.debug('Worker closed', { worker: name });
      } catch (error) {
        logger.error('Failed to close worker', error as Error, { worker: name });
      }
    }

    // Close queues
    for (const [name, queue] of this.queues) {
      try {
        await queue.close();
        logger.debug('Queue closed', { queue: name });
      } catch (error) {
        logger.error('Failed to close queue', error as Error, { queue: name });
      }
    }

    this.workers.clear();
    this.queues.clear();

    logger.info('✅ Queue manager closed');
  }
}
