import { config } from 'dotenv';
import { z } from 'zod';

// Load environment variables
config();

// Define the configuration schema with Zod
const ConfigSchema = z.object({
  // Discord Configuration
  discord: z.object({
    token: z.string().min(1, 'Discord token is required'),
    clientId: z.string().min(1, 'Discord client ID is required'),
    clientSecret: z.string().min(1, 'Discord client secret is required'),
    redirectUri: z.string().url('Invalid Discord redirect URI'),
  }),

  // Database Configuration
  database: z.object({
    url: z.string().url('Invalid database URL'),
    directUrl: z.string().url('Invalid direct database URL').optional(),
  }),

  // Redis Configuration
  redis: z.object({
    url: z.string().url('Invalid Redis URL'),
  }),

  // Web Configuration
  web: z.object({
    port: z.coerce.number().int().min(1).max(65535).default(3000),
    host: z.string().default('0.0.0.0'),
    sessionSecret: z.string().min(32, 'Session secret must be at least 32 characters'),
    apiSecret: z.string().min(32, 'API secret must be at least 32 characters'),
    corsOrigin: z.string().url('Invalid CORS origin').default('http://localhost:3000'),
    csrfSecret: z.string().min(32, 'CSRF secret must be at least 32 characters'),
  }),

  // Worker Configuration
  worker: z.object({
    concurrency: z.coerce.number().int().min(1).max(100).default(5),
  }),

  // Application Settings
  app: z.object({
    nodeEnv: z.enum(['development', 'production', 'test']).default('development'),
    logLevel: z.enum(['error', 'warn', 'info', 'debug']).default('info'),
  }),

  // Premium System
  premium: z.object({
    enabled: z.coerce.boolean().default(true),
    stripeSecretKey: z.string().optional(),
    stripeWebhookSecret: z.string().optional(),
  }),

  // File Storage
  storage: z.object({
    uploadsDir: z.string().default('./uploads'),
    transcriptsDir: z.string().default('./transcripts'),
    maxFileSize: z.coerce.number().int().min(1).default(10485760), // 10MB
  }),

  // Feature Flags
  features: z.object({
    enableMetrics: z.coerce.boolean().default(true),
    enableSharding: z.coerce.boolean().default(false),
  }),
});

export type Config = z.infer<typeof ConfigSchema>;

/**
 * Parse and validate the configuration from environment variables
 */
function parseConfig(): Config {
  const envConfig = {
    discord: {
      token: process.env.DISCORD_TOKEN,
      clientId: process.env.DISCORD_CLIENT_ID,
      clientSecret: process.env.DISCORD_CLIENT_SECRET,
      redirectUri: process.env.DISCORD_REDIRECT_URI,
    },
    database: {
      url: process.env.DATABASE_URL,
      directUrl: process.env.DIRECT_URL,
    },
    redis: {
      url: process.env.REDIS_URL,
    },
    web: {
      port: process.env.WEB_PORT,
      host: process.env.WEB_HOST,
      sessionSecret: process.env.SESSION_SECRET,
      apiSecret: process.env.API_SECRET,
      corsOrigin: process.env.CORS_ORIGIN,
      csrfSecret: process.env.CSRF_SECRET,
    },
    worker: {
      concurrency: process.env.WORKER_CONCURRENCY,
    },
    app: {
      nodeEnv: process.env.NODE_ENV,
      logLevel: process.env.LOG_LEVEL,
    },
    premium: {
      enabled: process.env.ENABLE_PREMIUM,
      stripeSecretKey: process.env.STRIPE_SECRET_KEY,
      stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET,
    },
    storage: {
      uploadsDir: process.env.UPLOADS_DIR,
      transcriptsDir: process.env.TRANSCRIPTS_DIR,
      maxFileSize: process.env.MAX_FILE_SIZE,
    },
    features: {
      enableMetrics: process.env.ENABLE_METRICS,
      enableSharding: process.env.ENABLE_SHARDING,
    },
  };

  try {
    return ConfigSchema.parse(envConfig);
  } catch (error) {
    if (error instanceof z.ZodError) {
      console.error('Configuration validation failed:');
      error.errors.forEach((err) => {
        console.error(`  ${err.path.join('.')}: ${err.message}`);
      });
    }
    throw new Error('Invalid configuration');
  }
}

// Export the validated configuration
export const config = parseConfig();

// Export the schema for testing
export { ConfigSchema };
