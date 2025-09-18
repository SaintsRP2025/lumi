/**
 * Redis service for caching and state management
 */

import Redis from 'ioredis';
import { env, getRedisConfig } from '@lumi/config';
import { logger } from '@lumi/shared';

/**
 * Create Redis client with configuration
 */
export function createRedisClient(): Redis {
  const config = getRedisConfig();
  
  const redis = new Redis(config.url, {
    retryDelayOnFailover: config.retryDelayOnFailover,
    enableReadyCheck: config.enableReadyCheck,
    lazyConnect: config.lazyConnect,
    maxRetriesPerRequest: 3,
    
    // Logging
    showFriendlyErrorStack: !env.NODE_ENV || env.NODE_ENV === 'development',
  });

  // Event handlers
  redis.on('connect', () => {
    logger.info('🔗 Connecting to Redis...');
  });

  redis.on('ready', () => {
    logger.info('✅ Redis connection ready');
  });

  redis.on('error', (error) => {
    logger.error('❌ Redis connection error', error);
  });

  redis.on('close', () => {
    logger.info('🔌 Redis connection closed');
  });

  redis.on('reconnecting', () => {
    logger.info('🔄 Reconnecting to Redis...');
  });

  return redis;
}

/**
 * Redis key utilities
 */
export class RedisKeys {
  static guildSettings(guildId: string): string {
    return `guild_settings:${guildId}`;
  }

  static member(guildId: string, userId: string): string {
    return `member:${guildId}:${userId}`;
  }

  static ticket(ticketId: string): string {
    return `ticket:${ticketId}`;
  }

  static cooldown(command: string, userId: string, guildId: string): string {
    return `cooldown:${command}:${guildId}:${userId}`;
  }

  static rateLimit(key: string): string {
    return `ratelimit:${key}`;
  }

  static session(sessionId: string): string {
    return `session:${sessionId}`;
  }

  static cache(key: string): string {
    return `cache:${key}`;
  }

  static queue(queueName: string): string {
    return `bull:${queueName}`;
  }

  static lock(resource: string): string {
    return `lock:${resource}`;
  }
}

/**
 * Redis service with common operations
 */
export class RedisService {
  constructor(private redis: Redis) {}

  /**
   * Set with expiration
   */
  async setex(key: string, seconds: number, value: string): Promise<void> {
    await this.redis.setex(key, seconds, value);
  }

  /**
   * Set JSON object with expiration
   */
  async setJson(key: string, value: object, seconds?: number): Promise<void> {
    const serialized = JSON.stringify(value);
    if (seconds) {
      await this.redis.setex(key, seconds, serialized);
    } else {
      await this.redis.set(key, serialized);
    }
  }

  /**
   * Get JSON object
   */
  async getJson<T = unknown>(key: string): Promise<T | null> {
    const value = await this.redis.get(key);
    if (!value) return null;
    
    try {
      return JSON.parse(value) as T;
    } catch {
      return null;
    }
  }

  /**
   * Delete keys by pattern
   */
  async deletePattern(pattern: string): Promise<number> {
    const keys = await this.redis.keys(pattern);
    if (keys.length === 0) return 0;
    
    return await this.redis.del(...keys);
  }

  /**
   * Increment counter
   */
  async increment(key: string, ttl?: number): Promise<number> {
    const value = await this.redis.incr(key);
    if (ttl && value === 1) {
      await this.redis.expire(key, ttl);
    }
    return value;
  }

  /**
   * Rate limiting with sliding window
   */
  async checkRateLimit(
    key: string,
    limit: number,
    windowSeconds: number
  ): Promise<{ allowed: boolean; remaining: number; resetTime: number }> {
    const now = Date.now();
    const window = windowSeconds * 1000;
    const clearBefore = now - window;

    // Use Redis pipeline for atomic operations
    const pipeline = this.redis.pipeline();
    
    // Remove old entries
    pipeline.zremrangebyscore(key, 0, clearBefore);
    
    // Count current entries
    pipeline.zcard(key);
    
    // Add current request
    pipeline.zadd(key, now, now);
    
    // Set expiration
    pipeline.expire(key, windowSeconds);

    const results = await pipeline.exec();
    const count = results?.[1]?.[1] as number || 0;

    const allowed = count < limit;
    const remaining = Math.max(0, limit - count - 1);
    const resetTime = now + window;

    return { allowed, remaining, resetTime };
  }

  /**
   * Distributed lock
   */
  async acquireLock(
    resource: string,
    ttl: number = 30000,
    retryCount: number = 3,
    retryDelay: number = 100
  ): Promise<string | null> {
    const lockKey = RedisKeys.lock(resource);
    const lockValue = Math.random().toString(36);

    for (let i = 0; i < retryCount; i++) {
      const result = await this.redis.set(lockKey, lockValue, 'PX', ttl, 'NX');
      
      if (result === 'OK') {
        return lockValue;
      }

      if (i < retryCount - 1) {
        await new Promise(resolve => setTimeout(resolve, retryDelay * Math.pow(2, i)));
      }
    }

    return null;
  }

  /**
   * Release distributed lock
   */
  async releaseLock(resource: string, lockValue: string): Promise<boolean> {
    const lockKey = RedisKeys.lock(resource);
    
    const script = `
      if redis.call("get", KEYS[1]) == ARGV[1] then
        return redis.call("del", KEYS[1])
      else
        return 0
      end
    `;

    const result = await this.redis.eval(script, 1, lockKey, lockValue) as number;
    return result === 1;
  }

  /**
   * Cache with automatic JSON serialization
   */
  async cacheGet<T = unknown>(key: string): Promise<T | null> {
    return this.getJson<T>(RedisKeys.cache(key));
  }

  async cacheSet(key: string, value: unknown, ttl: number = 3600): Promise<void> {
    await this.setJson(RedisKeys.cache(key), value, ttl);
  }

  async cacheDelete(key: string): Promise<void> {
    await this.redis.del(RedisKeys.cache(key));
  }

  /**
   * Pub/Sub helpers
   */
  async publish(channel: string, message: object): Promise<void> {
    await this.redis.publish(channel, JSON.stringify(message));
  }

  subscribe(channel: string, handler: (message: unknown) => void): void {
    const subscriber = this.redis.duplicate();
    
    subscriber.subscribe(channel);
    subscriber.on('message', (receivedChannel, message) => {
      if (receivedChannel === channel) {
        try {
          const parsed = JSON.parse(message);
          handler(parsed);
        } catch (error) {
          logger.error('Failed to parse Redis message', error as Error, {
            channel,
            message,
          });
        }
      }
    });
  }

  /**
   * Health check
   */
  async isHealthy(): Promise<boolean> {
    try {
      const result = await this.redis.ping();
      return result === 'PONG';
    } catch {
      return false;
    }
  }

  /**
   * Get connection info
   */
  getInfo(): {
    status: string;
    host?: string;
    port?: number;
    db: number;
  } {
    return {
      status: this.redis.status,
      host: this.redis.options.host,
      port: this.redis.options.port,
      db: this.redis.options.db || 0,
    };
  }
}
