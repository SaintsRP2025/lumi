/**
 * Global error handling middleware
 */

import type { Request, Response, NextFunction } from 'express';
import { logger } from '@lumi/shared';

/**
 * Global error handler
 */
export function errorHandler(
  error: Error,
  req: Request,
  res: Response,
  next: NextFunction
): void {
  // Log the error
  logger.error('Web dashboard error', error, {
    path: req.path,
    method: req.method,
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    user: req.user ? (req.user as any).id : 'anonymous',
  });

  // Determine error status
  const status = (error as any).status || (error as any).statusCode || 500;

  // Handle different error types
  if (req.xhr || req.headers.accept?.includes('application/json')) {
    // API request - return JSON error
    res.status(status).json({
      error: {
        message: status === 500 ? 'Internal server error' : error.message,
        status,
      },
    });
  } else {
    // Web request - render error page
    res.status(status).render('error', {
      title: getErrorTitle(status),
      error: {
        status,
        message: getErrorMessage(status, error),
      },
      user: req.user || null,
    });
  }
}

/**
 * Get user-friendly error title
 */
function getErrorTitle(status: number): string {
  switch (status) {
    case 400:
      return 'Bad Request';
    case 401:
      return 'Unauthorized';
    case 403:
      return 'Forbidden';
    case 404:
      return 'Page Not Found';
    case 429:
      return 'Too Many Requests';
    case 500:
      return 'Internal Server Error';
    case 502:
      return 'Bad Gateway';
    case 503:
      return 'Service Unavailable';
    default:
      return 'Error';
  }
}

/**
 * Get user-friendly error message
 */
function getErrorMessage(status: number, error: Error): string {
  switch (status) {
    case 400:
      return 'The request was invalid or malformed.';
    case 401:
      return 'You need to log in to access this page.';
    case 403:
      return 'You do not have permission to access this resource.';
    case 404:
      return 'The page you are looking for does not exist.';
    case 429:
      return 'Too many requests. Please try again later.';
    case 500:
      return 'An internal server error occurred. Please try again later.';
    case 502:
      return 'Bad gateway. The server is temporarily unavailable.';
    case 503:
      return 'Service unavailable. Please try again later.';
    default:
      return process.env.NODE_ENV === 'production' 
        ? 'An error occurred while processing your request.'
        : error.message;
  }
}
