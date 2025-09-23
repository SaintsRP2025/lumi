import rateLimit from 'express-rate-limit';
import { config } from '@lumi/config';

export const rateLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: config.app.nodeEnv === 'production' ? 100 : 1000, // requests per window
  message: {
    error: 'Too many requests',
    message: 'You have exceeded the rate limit. Please try again later.',
  },
  standardHeaders: true,
  legacyHeaders: false,
  // Skip rate limiting for specific routes
  skip: (req) => {
    const skipPaths = ['/health', '/metrics'];
    return skipPaths.includes(req.path);
  },
});
