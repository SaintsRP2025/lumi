/**
 * CSRF protection middleware
 */

import csrf from 'csrf';
import type { Application, Request, Response, NextFunction } from 'express';
import { logger } from '@lumi/shared';

const tokens = new csrf();

/**
 * Setup CSRF protection
 */
export function setupCSRF(app: Application): void {
  // Generate CSRF secret for the session
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (!req.session.csrfSecret) {
      req.session.csrfSecret = tokens.secretSync();
    }
    next();
  });

  // Add CSRF token to all templates
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (req.session.csrfSecret) {
      res.locals.csrfToken = tokens.create(req.session.csrfSecret);
    }
    next();
  });

  // CSRF validation middleware
  app.use('/api', csrfProtection);
  app.use('/auth/logout', csrfProtection);
}

/**
 * CSRF protection middleware for sensitive routes
 */
function csrfProtection(req: Request, res: Response, next: NextFunction): void {
  // Skip CSRF for GET requests and health checks
  if (req.method === 'GET' || req.path === '/health') {
    return next();
  }

  const token = req.headers['x-csrf-token'] as string || req.body._csrf;
  const secret = req.session.csrfSecret;

  if (!secret) {
    logger.warn('CSRF validation failed: No secret in session', {
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      path: req.path,
    });
    return res.status(403).json({ error: 'CSRF token invalid' });
  }

  if (!token) {
    logger.warn('CSRF validation failed: No token provided', {
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      path: req.path,
    });
    return res.status(403).json({ error: 'CSRF token required' });
  }

  if (!tokens.verify(secret, token)) {
    logger.warn('CSRF validation failed: Invalid token', {
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      path: req.path,
    });
    return res.status(403).json({ error: 'CSRF token invalid' });
  }

  next();
}
