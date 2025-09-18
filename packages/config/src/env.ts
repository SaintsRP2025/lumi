import { z } from 'zod';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

/**
 * Environment variable schema with validation
 */
const envSchema = z.object({
  // Core Discord Configuration
  DISCORD_TOKEN: z.string().min(1, 'Discord token is required'),
  DISCORD_CLIENT_ID: z.string().min(1, 'Discord client ID is required'),
  DISCORD_CLIENT_SECRET: z.string().min(1, 'Discord client secret is required'),
  DISCORD_REDIRECT_URI: z.string().url('Discord redirect URI must be a valid URL'),

  // Database Configuration
  DATABASE_URL: z.string().url('Database URL must be a valid PostgreSQL connection string'),
  
  // Redis Configuration
  REDIS_URL: z.string().url('Redis URL must be a valid connection string').default('redis://localhost:6379'),
  
  // Environment
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  
  // Server Configuration
  WEB_PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  API_PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  
  // Session Configuration
  SESSION_SECRET: z.string().min(32, 'Session secret must be at least 32 characters'),
  
  // Bot Configuration
  BOT_PREFIX: z.string().min(1).max(5).default('!'),
  BOT_INVITE_URL: z.string().url().optional(),
  
  // Logging and Monitoring
  LOG_LEVEL: z.enum(['error', 'warn', 'info', 'debug']).default('info'),
  ENABLE_METRICS: z.coerce.boolean().default(true),
  SENTRY_DSN: z.string().url().optional(),
  
  // External Services
  WEBHOOK_URL: z.string().url().optional(),
  SUPPORT_EMAIL: z.string().email().optional(),
  
  // Security
  CORS_ORIGIN: z.string().default('http://localhost:3000'),
  TRUST_PROXY: z.coerce.boolean().default(false),
  
  // Features
  ENABLE_PREMIUM: z.coerce.boolean().default(true),
  ENABLE_TRANSCRIPTS: z.coerce.boolean().default(true),
  ENABLE_VOICE_TRACKING: z.coerce.boolean().default(false),
  
  // File Storage
  UPLOAD_DIR: z.string().default('./uploads'),
  MAX_FILE_SIZE: z.coerce.number().int().positive().default(10485760), // 10MB
  
  // Rate Limiting
  RATE_LIMIT_WINDOW: z.coerce.number().int().positive().default(900000), // 15 minutes
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(100),
  
  // Sharding
  SHARD_COUNT: z.coerce.number().int().positive().optional(),
  SHARD_ID: z.coerce.number().int().min(0).optional(),
  
  // Worker Configuration
  WORKER_CONCURRENCY: z.coerce.number().int().positive().default(5),
  WORKER_TIMEOUT: z.coerce.number().int().positive().default(30000), // 30 seconds
  
  // Premium Configuration
  STRIPE_SECRET_KEY: z.string().optional(),
  STRIPE_WEBHOOK_SECRET: z.string().optional(),
  PREMIUM_WEBHOOK_URL: z.string().url().optional(),
});

/**
 * Parsed and validated environment variables
 */
export const env = envSchema.parse(process.env);

/**
 * Environment variable schema type
 */
export type Env = z.infer<typeof envSchema>;

/**
 * Check if running in production
 */
export const isProduction = env.NODE_ENV === 'production';

/**
 * Check if running in development
 */
export const isDevelopment = env.NODE_ENV === 'development';

/**
 * Check if running in test
 */
export const isTest = env.NODE_ENV === 'test';

/**
 * Get database configuration
 */
export const getDatabaseConfig = () => ({
  url: env.DATABASE_URL,
  ssl: isProduction ? { rejectUnauthorized: false } : false,
});

/**
 * Get Redis configuration
 */
export const getRedisConfig = () => ({
  url: env.REDIS_URL,
  retryDelayOnFailover: 100,
  enableReadyCheck: false,
  lazyConnect: true,
});

/**
 * Get Discord configuration
 */
export const getDiscordConfig = () => ({
  token: env.DISCORD_TOKEN,
  clientId: env.DISCORD_CLIENT_ID,
  clientSecret: env.DISCORD_CLIENT_SECRET,
  redirectUri: env.DISCORD_REDIRECT_URI,
  inviteUrl: env.BOT_INVITE_URL,
});

/**
 * Get logging configuration
 */
export const getLoggingConfig = () => ({
  level: env.LOG_LEVEL,
  pretty: isDevelopment,
  redact: isProduction ? ['req.headers.authorization'] : [],
});

/**
 * Get security configuration
 */
export const getSecurityConfig = () => ({
  sessionSecret: env.SESSION_SECRET,
  corsOrigin: env.CORS_ORIGIN,
  trustProxy: env.TRUST_PROXY,
});

/**
 * Validate required environment variables on import
 */
try {
  envSchema.parse(process.env);
} catch (error) {
  console.error('❌ Invalid environment configuration:');
  if (error instanceof z.ZodError) {
    error.errors.forEach((err) => {
      console.error(`   ${err.path.join('.')}: ${err.message}`);
    });
  }
  process.exit(1);
}
