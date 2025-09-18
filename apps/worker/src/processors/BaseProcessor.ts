/**
 * Base processor class for job handling
 */

import type { Job } from 'bullmq';
import { logger } from '@lumi/shared';

/**
 * Base processor with common functionality
 */
export abstract class BaseProcessor {
  protected abstract processorName: string;

  /**
   * Process a job
   */
  async process(job: Job): Promise<unknown> {
    const startTime = Date.now();
    
    try {
      logger.info(`Processing job: ${this.processorName}`, {
        jobId: job.id,
        jobName: job.name,
        data: job.data,
      });

      // Update job progress
      await job.updateProgress(0);

      // Process the job
      const result = await this.handleJob(job);

      // Update progress to 100%
      await job.updateProgress(100);

      const duration = Date.now() - startTime;
      logger.info(`Job completed: ${this.processorName}`, {
        jobId: job.id,
        jobName: job.name,
        duration,
        result,
      });

      return result;
    } catch (error) {
      const duration = Date.now() - startTime;
      logger.error(`Job failed: ${this.processorName}`, error as Error, {
        jobId: job.id,
        jobName: job.name,
        duration,
        attempts: job.attemptsMade,
      });

      throw error;
    }
  }

  /**
   * Handle the specific job logic (to be implemented by subclasses)
   */
  protected abstract handleJob(job: Job): Promise<unknown>;

  /**
   * Update job progress with logging
   */
  protected async updateProgress(job: Job, progress: number, message?: string): Promise<void> {
    await job.updateProgress(progress);
    
    if (message) {
      logger.debug(`Job progress: ${this.processorName}`, {
        jobId: job.id,
        progress,
        message,
      });
    }
  }

  /**
   * Validate job data
   */
  protected validateJobData<T = unknown>(job: Job, requiredFields: string[]): T {
    const data = job.data as T;
    
    for (const field of requiredFields) {
      if (!(field in (data as any)) || (data as any)[field] === undefined || (data as any)[field] === null) {
        throw new Error(`Missing required field: ${field}`);
      }
    }

    return data;
  }

  /**
   * Sleep for specified milliseconds
   */
  protected sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Retry operation with exponential backoff
   */
  protected async retry<T>(
    operation: () => Promise<T>,
    maxAttempts: number = 3,
    baseDelay: number = 1000
  ): Promise<T> {
    let lastError: Error;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        return await operation();
      } catch (error) {
        lastError = error as Error;
        
        if (attempt === maxAttempts) {
          break;
        }

        const delay = baseDelay * Math.pow(2, attempt - 1);
        await this.sleep(delay);
        
        logger.debug(`Retrying operation: ${this.processorName}`, {
          attempt,
          maxAttempts,
          delay,
          error: lastError.message,
        });
      }
    }

    throw lastError!;
  }
}
