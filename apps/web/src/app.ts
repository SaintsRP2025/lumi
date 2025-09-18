/**
 * Express application setup
 */

import express from 'express';
import session from 'express-session';
import RedisStore from 'connect-redis';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import pinoHttp from 'pino-http';
import path from 'path';
import { fileURLToPath } from 'url';
import type { Redis } from 'ioredis';

import { env, getSecurityConfig } from '@lumi/config';
import { logger } from '@lumi/shared';
import { setupAuthentication } from './middleware/auth.js';
import { setupCSRF } from './middleware/csrf.js';
import { errorHandler } from './middleware/errorHandler.js';

// Routes
import authRoutes from './routes/auth.js';
import apiRoutes from './routes/api/index.js';
import dashboardRoutes from './routes/dashboard.js';
import healthRoutes from './routes/health.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Create and configure Express application
 */
export async function createApp(redis: Redis): Promise<express.Application> {
  const app = express();
  const securityConfig = getSecurityConfig();

  // Trust proxy in production
  if (env.TRUST_PROXY) {
    app.set('trust proxy', 1);
  }

  // Security middleware
  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://cdn.jsdelivr.net'],
        scriptSrc: ["'self'", "'unsafe-inline'", 'https://cdn.jsdelivr.net'],
        imgSrc: ["'self'", 'data:', 'https://cdn.discordapp.com'],
        connectSrc: ["'self'"],
        fontSrc: ["'self'", 'https://cdn.jsdelivr.net'],
      },
    },
    crossOriginEmbedderPolicy: false,
  }));

  // CORS
  app.use(cors({
    origin: securityConfig.corsOrigin,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token'],
  }));

  // Rate limiting
  const limiter = rateLimit({
    windowMs: env.RATE_LIMIT_WINDOW,
    max: env.RATE_LIMIT_MAX,
    message: {
      error: 'Too many requests from this IP, please try again later.',
    },
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req) => {
      // Skip rate limiting for health checks
      return req.path === '/health';
    },
  });
  app.use(limiter);

  // Compression
  app.use(compression());

  // Body parsing
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));

  // Logging
  app.use(pinoHttp({
    logger: logger as any,
    autoLogging: {
      ignore: (req) => req.url === '/health',
    },
    customLogLevel: (req, res, err) => {
      if (res.statusCode >= 400 && res.statusCode < 500) {
        return 'warn';
      } else if (res.statusCode >= 500 || err) {
        return 'error';
      }
      return 'info';
    },
  }));

  // Session configuration
  const sessionStore = new RedisStore({
    client: redis,
    prefix: 'lumi:session:',
  });

  app.use(session({
    store: sessionStore,
    secret: securityConfig.sessionSecret,
    name: 'lumi.sid',
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: env.NODE_ENV === 'production',
      httpOnly: true,
      maxAge: 24 * 60 * 60 * 1000, // 24 hours
      sameSite: 'lax',
    },
  }));

  // View engine setup
  app.set('view engine', 'ejs');
  app.set('views', path.join(__dirname, 'views'));
  app.set('view cache', env.NODE_ENV === 'production');

  // Static files
  app.use('/static', express.static(path.join(__dirname, 'public'), {
    maxAge: env.NODE_ENV === 'production' ? '1d' : 0,
    etag: true,
    lastModified: true,
  }));

  // Authentication setup
  await setupAuthentication(app);

  // CSRF protection (after authentication)
  setupCSRF(app);

  // Routes
  app.use('/health', healthRoutes);
  app.use('/auth', authRoutes);
  app.use('/api', apiRoutes);
  app.use('/', dashboardRoutes);

  // Global error handler
  app.use(errorHandler);

  // 404 handler
  app.use('*', (req, res) => {
    res.status(404).render('error', {
      title: 'Page Not Found',
      error: {
        status: 404,
        message: 'The page you are looking for does not exist.',
      },
      user: req.user || null,
    });
  });

  return app;
}
