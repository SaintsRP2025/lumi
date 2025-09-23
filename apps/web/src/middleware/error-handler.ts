import type { Request, Response, NextFunction, ErrorRequestHandler } from 'express';
import { createLogger } from '../infra/logger';
import { LumiError } from '@lumi/shared';

const logger = createLogger('error-handler');

export const errorHandler: ErrorRequestHandler = (error, req, res, next) => {
  // Log the error
  logger.error({
    error: {
      message: error.message,
      stack: error.stack,
      code: error.code,
    },
    request: {
      method: req.method,
      url: req.url,
      headers: req.headers,
      user: req.user?.id,
    },
  }, 'Request error');

  // Handle known error types
  if (error instanceof LumiError) {
    return res.status(error.statusCode).json({
      success: false,
      error: error.code,
      message: error.message,
      details: error.details,
    });
  }

  // Handle validation errors
  if (error.name === 'ValidationError') {
    return res.status(400).json({
      success: false,
      error: 'VALIDATION_ERROR',
      message: 'Invalid request data',
      details: error.details || error.message,
    });
  }

  // Handle authentication errors
  if (error.name === 'AuthenticationError') {
    return res.status(401).json({
      success: false,
      error: 'AUTHENTICATION_ERROR',
      message: 'Authentication required',
    });
  }

  // Handle authorization errors
  if (error.name === 'AuthorizationError') {
    return res.status(403).json({
      success: false,
      error: 'AUTHORIZATION_ERROR',
      message: 'Insufficient permissions',
    });
  }

  // Default error response
  const statusCode = error.statusCode || error.status || 500;
  const message = statusCode === 500 ? 'Internal server error' : error.message;

  res.status(statusCode).json({
    success: false,
    error: 'INTERNAL_ERROR',
    message,
    ...(process.env.NODE_ENV === 'development' && {
      stack: error.stack,
    }),
  });
};

export const notFoundHandler = (req: Request, res: Response) => {
  // Check if it's an API request
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({
      success: false,
      error: 'NOT_FOUND',
      message: 'Endpoint not found',
    });
  }

  // Render 404 page for web requests
  res.status(404).render('error', {
    title: 'Page Not Found',
    statusCode: 404,
    message: 'The page you are looking for does not exist.',
  });
};
