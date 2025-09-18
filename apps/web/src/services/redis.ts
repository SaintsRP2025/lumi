/**
 * Redis service for web dashboard
 */

import Redis from 'ioredis';
import { env, getRedisConfig } from '@lumi/config';
import { logger } from '@lumi/shared';

/**
 * Create Redis client for web dashboard
 */
export function createRedisClient(): Redis {
  const config = getRedisConfig();
  
  const redis = new Redis(config.url, {
    retryDelayOnFailover: config.retryDelayOnFailover,
    enableReadyCheck: config.enableReadyCheck,
    lazyConnect: config.lazyConnect,
    maxRetriesPerRequest: 3,
    keyPrefix: 'lumi:web:',
    
    // Logging
    showFriendlyErrorStack: env.NODE_ENV === 'development',
  });

  // Event handlers
  redis.on('connect', () => {
    logger.info('🔗 Web dashboard connecting to Redis...');
  });

  redis.on('ready', () => {
    logger.info('✅ Web dashboard Redis connection ready');
  });

  redis.on('error', (error) => {
    logger.error('❌ Web dashboard Redis connection error', error);
  });

  redis.on('close', () => {
    logger.info('🔌 Web dashboard Redis connection closed');
  });

  redis.on('reconnecting', () => {
    logger.info('🔄 Web dashboard reconnecting to Redis...');
  });

  return redis;
}
