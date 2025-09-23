import express from 'express';
import session from 'express-session';
import RedisStore from 'connect-redis';
import Redis from 'ioredis';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import morgan from 'morgan';
import pinoHttp from 'pino-http';
import path from 'path';
import { config } from '@lumi/config';
import { createLogger } from './infra/logger';
import { setupAuth } from './auth/setup';
import { apiRoutes } from './routes/api';
import { authRoutes } from './routes/auth';
import { dashboardRoutes } from './routes/dashboard';
import { errorHandler, notFoundHandler } from './middleware/error-handler';
import { rateLimiter } from './middleware/rate-limiter';

const logger = createLogger('server');

export class WebServer {
  private app: express.Application;
  private server: any;
  private redis: Redis;

  constructor() {
    this.app = express();
    this.redis = new Redis(config.redis.url, {
      keyPrefix: 'lumi:session:',
      lazyConnect: true,
    });
    
    this.setupMiddleware();
    this.setupRoutes();
    this.setupErrorHandling();
  }

  private setupMiddleware(): void {
    // Security headers
    this.app.use(helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'", "https://cdn.jsdelivr.net", "https://fonts.googleapis.com"],
          scriptSrc: ["'self'", "'unsafe-inline'", "https://cdn.jsdelivr.net"],
          fontSrc: ["'self'", "https://fonts.gstatic.com", "https://cdn.jsdelivr.net"],
          imgSrc: ["'self'", "data:", "https:", "http:"],
          connectSrc: ["'self'"],
        },
      },
    }));

    // CORS
    this.app.use(cors({
      origin: config.web.corsOrigin,
      credentials: true,
    }));

    // Compression
    this.app.use(compression());

    // Request logging
    if (config.app.nodeEnv === 'production') {
      this.app.use(pinoHttp({ logger }));
    } else {
      this.app.use(morgan('dev'));
    }

    // Body parsing
    this.app.use(express.json({ limit: '10mb' }));
    this.app.use(express.urlencoded({ extended: true, limit: '10mb' }));

    // Rate limiting
    this.app.use(rateLimiter);

    // Session configuration
    const store = new RedisStore({ client: this.redis });
    this.app.use(session({
      store,
      secret: config.web.sessionSecret,
      resave: false,
      saveUninitialized: false,
      name: 'lumi.session',
      cookie: {
        secure: config.app.nodeEnv === 'production',
        httpOnly: true,
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
        sameSite: 'lax',
      },
    }));

    // Passport authentication
    setupAuth(this.app);

    // Static files
    this.app.use('/static', express.static(path.join(__dirname, '../../public')));
    
    // View engine
    this.app.set('view engine', 'ejs');
    this.app.set('views', path.join(__dirname, '../views'));
  }

  private setupRoutes(): void {
    // Health check
    this.app.get('/health', (req, res) => {
      res.json({ status: 'ok', timestamp: new Date().toISOString() });
    });

    // Metrics endpoint (basic)
    this.app.get('/metrics', (req, res) => {
      res.json({
        uptime: process.uptime(),
        memory: process.memoryUsage(),
        timestamp: new Date().toISOString(),
      });
    });

    // Main routes
    this.app.use('/auth', authRoutes);
    this.app.use('/api', apiRoutes);
    this.app.use('/dashboard', dashboardRoutes);
    
    // Root redirect
    this.app.get('/', (req, res) => {
      if (req.user) {
        res.redirect('/dashboard');
      } else {
        res.render('index', { title: 'Lumi Discord Bot' });
      }
    });
  }

  private setupErrorHandling(): void {
    this.app.use(notFoundHandler);
    this.app.use(errorHandler);
  }

  async start(): Promise<void> {
    try {
      // Connect to Redis
      await this.redis.ping();
      logger.info('✅ Connected to Redis');

      // Start server - bind to configured host to accept external connections
      this.server = this.app.listen(config.web.port, config.web.host, () => {
        logger.info({ port: config.web.port, host: config.web.host }, '🌐 Web server listening');
      });

      // Handle server errors
      this.server.on('error', (error: any) => {
        if (error.code === 'EADDRINUSE') {
          logger.error({ port: config.web.port }, '❌ Port already in use');
        } else {
          logger.error({ error }, '❌ Server error');
        }
        throw error;
      });

    } catch (error) {
      logger.error({ error }, '❌ Failed to start web server');
      throw error;
    }
  }

  async stop(): Promise<void> {
    logger.info('🛑 Stopping web server...');

    try {
      if (this.server) {
        await new Promise<void>((resolve, reject) => {
          this.server.close((error: any) => {
            if (error) reject(error);
            else resolve();
          });
        });
      }

      this.redis.disconnect();
      logger.info('✅ Web server stopped gracefully');
    } catch (error) {
      logger.error({ error }, '❌ Error during web server shutdown');
      throw error;
    }
  }
}
