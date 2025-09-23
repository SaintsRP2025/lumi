import Redis from 'ioredis';
import { config } from '@lumi/config';
import { createLogger } from './logger';
import { BOT_CONFIG } from '@lumi/shared';

const logger = createLogger('cache');

export class CacheManager {
  private redis: Redis;

  constructor() {
    this.redis = new Redis(config.redis.url, {
      maxRetriesPerRequest: 3,
      retryDelayOnFailover: 100,
      enableReadyCheck: false,
      lazyConnect: true,
      keyPrefix: 'lumi:cache:',
    });
  }

  async connect(): Promise<void> {
    try {
      logger.info('🔗 Connecting to Redis cache...');
      await this.redis.ping();
      logger.info('✅ Cache manager connected');
    } catch (error) {
      logger.error({ error }, '❌ Failed to connect to Redis cache');
      throw error;
    }
  }

  async disconnect(): Promise<void> {
    logger.info('🔌 Disconnecting cache manager...');
    this.redis.disconnect();
    logger.info('✅ Cache manager disconnected');
  }

  /**
   * Set a value in the cache
   */
  async set(key: string, value: any, ttl?: number): Promise<void> {
    const serialized = JSON.stringify(value);
    
    if (ttl) {
      await this.redis.setex(key, ttl, serialized);
    } else {
      await this.redis.set(key, serialized);
    }
  }

  /**
   * Get a value from the cache
   */
  async get<T = any>(key: string): Promise<T | null> {
    const value = await this.redis.get(key);
    if (!value) return null;

    try {
      return JSON.parse(value) as T;
    } catch (error) {
      logger.warn({ key, error }, 'Failed to parse cached value');
      return null;
    }
  }

  /**
   * Delete a value from the cache
   */
  async delete(key: string): Promise<void> {
    await this.redis.del(key);
  }

  /**
   * Check if a key exists
   */
  async exists(key: string): Promise<boolean> {
    return (await this.redis.exists(key)) === 1;
  }

  /**
   * Set TTL for a key
   */
  async expire(key: string, ttl: number): Promise<void> {
    await this.redis.expire(key, ttl);
  }

  /**
   * Increment a value
   */
  async increment(key: string, amount: number = 1): Promise<number> {
    return await this.redis.incrby(key, amount);
  }

  /**
   * Cache guild settings
   */
  async setGuildSettings(guildId: string, settings: any): Promise<void> {
    const key = `guild:settings:${guildId}`;
    await this.set(key, settings, BOT_CONFIG.SETTINGS_CACHE_TTL / 1000);
  }

  /**
   * Get cached guild settings
   */
  async getGuildSettings(guildId: string): Promise<any | null> {
    const key = `guild:settings:${guildId}`;
    return await this.get(key);
  }

  /**
   * Cache member data
   */
  async setMemberData(guildId: string, userId: string, data: any): Promise<void> {
    const key = `member:${guildId}:${userId}`;
    await this.set(key, data, BOT_CONFIG.MEMBER_CACHE_TTL / 1000);
  }

  /**
   * Get cached member data
   */
  async getMemberData(guildId: string, userId: string): Promise<any | null> {
    const key = `member:${guildId}:${userId}`;
    return await this.get(key);
  }

  /**
   * Cache command cooldown
   */
  async setCooldown(userId: string, commandName: string, cooldown: number): Promise<void> {
    const key = `cooldown:${userId}:${commandName}`;
    await this.set(key, Date.now(), cooldown);
  }

  /**
   * Check command cooldown
   */
  async getCooldown(userId: string, commandName: string): Promise<number | null> {
    const key = `cooldown:${userId}:${commandName}`;
    return await this.get(key);
  }

  /**
   * Cache XP cooldown
   */
  async setXpCooldown(guildId: string, userId: string): Promise<void> {
    const key = `xp:cooldown:${guildId}:${userId}`;
    await this.set(key, Date.now(), BOT_CONFIG.XP_COOLDOWN / 1000);
  }

  /**
   * Check XP cooldown
   */
  async hasXpCooldown(guildId: string, userId: string): Promise<boolean> {
    const key = `xp:cooldown:${guildId}:${userId}`;
    return await this.exists(key);
  }

  /**
   * Cache invite data
   */
  async setInviteData(guildId: string, invites: any): Promise<void> {
    const key = `invites:${guildId}`;
    await this.set(key, invites, BOT_CONFIG.INVITE_CACHE_TTL / 1000);
  }

  /**
   * Get cached invite data
   */
  async getInviteData(guildId: string): Promise<any | null> {
    const key = `invites:${guildId}`;
    return await this.get(key);
  }

  /**
   * Cache rate limit data
   */
  async setRateLimit(key: string, count: number, window: number): Promise<void> {
    const rateLimitKey = `ratelimit:${key}`;
    await this.set(rateLimitKey, count, window);
  }

  /**
   * Check rate limit
   */
  async checkRateLimit(key: string, limit: number): Promise<{ allowed: boolean; remaining: number; resetTime: number }> {
    const rateLimitKey = `ratelimit:${key}`;
    const current = await this.get<number>(rateLimitKey) || 0;
    const ttl = await this.redis.ttl(rateLimitKey);
    
    if (current >= limit) {
      return {
        allowed: false,
        remaining: 0,
        resetTime: Date.now() + (ttl * 1000),
      };
    }

    // Increment counter
    await this.increment(rateLimitKey);
    
    return {
      allowed: true,
      remaining: limit - current - 1,
      resetTime: Date.now() + (ttl * 1000),
    };
  }

  /**
   * Get multiple keys with a pattern
   */
  async getKeys(pattern: string): Promise<string[]> {
    return await this.redis.keys(pattern);
  }

  /**
   * Clear cache by pattern
   */
  async clearPattern(pattern: string): Promise<void> {
    const keys = await this.getKeys(pattern);
    if (keys.length > 0) {
      await this.redis.del(...keys);
    }
  }

  /**
   * Clear all guild-related cache
   */
  async clearGuildCache(guildId: string): Promise<void> {
    await Promise.all([
      this.clearPattern(`guild:*:${guildId}`),
      this.clearPattern(`member:${guildId}:*`),
      this.clearPattern(`invites:${guildId}`),
    ]);
  }

  /**
   * Get cache statistics
   */
  async getStats() {
    const info = await this.redis.info('memory');
    const keyspace = await this.redis.info('keyspace');
    
    return {
      memory: info,
      keyspace: keyspace,
      connected: this.redis.status === 'ready',
    };
  }
}
