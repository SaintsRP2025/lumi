/**
 * Logging utilities
 */

import { LOG_CONFIG } from '@lumi/config';

/**
 * Log levels enum
 */
export enum LogLevel {
  ERROR = 0,
  WARN = 1,
  INFO = 2,
  DEBUG = 3,
}

/**
 * Log entry interface
 */
export interface LogEntry {
  level: LogLevel;
  message: string;
  category?: string;
  data?: Record<string, unknown>;
  timestamp: Date;
  error?: Error;
}

/**
 * Logger configuration
 */
export interface LoggerConfig {
  level: LogLevel;
  pretty?: boolean;
  categories?: string[];
  redact?: string[];
}

/**
 * Simple logger class
 */
export class Logger {
  private config: LoggerConfig;

  constructor(config: LoggerConfig) {
    this.config = config;
  }

  /**
   * Log an error message
   */
  error(message: string, error?: Error, data?: Record<string, unknown>, category?: string): void {
    this.log(LogLevel.ERROR, message, category, data, error);
  }

  /**
   * Log a warning message
   */
  warn(message: string, data?: Record<string, unknown>, category?: string): void {
    this.log(LogLevel.WARN, message, category, data);
  }

  /**
   * Log an info message
   */
  info(message: string, data?: Record<string, unknown>, category?: string): void {
    this.log(LogLevel.INFO, message, category, data);
  }

  /**
   * Log a debug message
   */
  debug(message: string, data?: Record<string, unknown>, category?: string): void {
    this.log(LogLevel.DEBUG, message, category, data);
  }

  /**
   * Log a message with specified level
   */
  private log(
    level: LogLevel,
    message: string,
    category?: string,
    data?: Record<string, unknown>,
    error?: Error
  ): void {
    if (level > this.config.level) return;

    const entry: LogEntry = {
      level,
      message,
      category,
      data: data ? this.redactSensitiveData(data) : undefined,
      timestamp: new Date(),
      error,
    };

    if (this.config.pretty) {
      this.prettyPrint(entry);
    } else {
      this.jsonPrint(entry);
    }
  }

  /**
   * Pretty print log entry (for development)
   */
  private prettyPrint(entry: LogEntry): void {
    const levelColors = {
      [LogLevel.ERROR]: '\x1b[31m', // Red
      [LogLevel.WARN]: '\x1b[33m',  // Yellow
      [LogLevel.INFO]: '\x1b[36m',  // Cyan
      [LogLevel.DEBUG]: '\x1b[37m', // White
    };

    const levelNames = {
      [LogLevel.ERROR]: 'ERROR',
      [LogLevel.WARN]: 'WARN ',
      [LogLevel.INFO]: 'INFO ',
      [LogLevel.DEBUG]: 'DEBUG',
    };

    const reset = '\x1b[0m';
    const color = levelColors[entry.level];
    const levelName = levelNames[entry.level];
    const timestamp = entry.timestamp.toISOString();
    const category = entry.category ? `[${entry.category}] ` : '';

    let output = `${color}${timestamp} ${levelName}${reset} ${category}${entry.message}`;

    if (entry.data) {
      output += `\n${JSON.stringify(entry.data, null, 2)}`;
    }

    if (entry.error) {
      output += `\n${entry.error.stack || entry.error.message}`;
    }

    console.log(output);
  }

  /**
   * JSON print log entry (for production)
   */
  private jsonPrint(entry: LogEntry): void {
    const logObject = {
      timestamp: entry.timestamp.toISOString(),
      level: LogLevel[entry.level].toLowerCase(),
      message: entry.message,
      category: entry.category,
      data: entry.data,
      error: entry.error ? {
        name: entry.error.name,
        message: entry.error.message,
        stack: entry.error.stack,
      } : undefined,
    };

    console.log(JSON.stringify(logObject));
  }

  /**
   * Redact sensitive data from log entries
   */
  private redactSensitiveData(data: Record<string, unknown>): Record<string, unknown> {
    if (!this.config.redact?.length) return data;

    const redacted = { ...data };

    for (const field of this.config.redact) {
      if (field in redacted) {
        redacted[field] = '[REDACTED]';
      }
    }

    return redacted;
  }

  /**
   * Create a child logger with additional context
   */
  child(category: string, data?: Record<string, unknown>): Logger {
    const childLogger = new Logger(this.config);
    
    // Override log method to include child context
    const originalLog = childLogger.log.bind(childLogger);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (childLogger as any).log = (
      level: LogLevel,
      message: string,
      cat?: string,
      logData?: Record<string, unknown>,
      error?: Error
    ) => {
      const combinedCategory = cat ? `${category}.${cat}` : category;
      const combinedData = data ? { ...data, ...logData } : logData;
      originalLog(level, message, combinedCategory, combinedData, error);
    };

    return childLogger;
  }
}

/**
 * Create a logger instance
 */
export function createLogger(config: LoggerConfig): Logger {
  return new Logger(config);
}

/**
 * Default logger instance
 */
export const logger = createLogger({
  level: LogLevel.INFO,
  pretty: process.env.NODE_ENV !== 'production',
  redact: ['password', 'token', 'secret', 'auth', 'authorization'],
});

/**
 * Audit logger for security events
 */
export const auditLogger = logger.child('audit');

/**
 * Performance logger for monitoring
 */
export const perfLogger = logger.child('performance');

/**
 * Security logger for auth events
 */
export const securityLogger = logger.child('security');

/**
 * Create a timing decorator
 */
export function timing(category = 'timing') {
  return function (target: unknown, propertyKey: string, descriptor: PropertyDescriptor) {
    const originalMethod = descriptor.value;

    descriptor.value = async function (...args: unknown[]) {
      const start = Date.now();
      const childLogger = perfLogger.child(`${category}.${propertyKey}`);
      
      try {
        const result = await originalMethod.apply(this, args);
        const duration = Date.now() - start;
        
        childLogger.info('Method completed', { duration, args: args.length });
        
        return result;
      } catch (error) {
        const duration = Date.now() - start;
        
        childLogger.error('Method failed', error as Error, { duration, args: args.length });
        
        throw error;
      }
    };

    return descriptor;
  };
}

/**
 * Create a rate limiting logger
 */
export function createRateLimitedLogger(
  baseLogger: Logger,
  windowMs = 60000, // 1 minute
  maxLogs = 10
): Logger {
  const logCounts = new Map<string, { count: number; resetTime: number }>();

  const rateLimitedLogger = Object.create(baseLogger);

  // Override all log methods
  ['error', 'warn', 'info', 'debug'].forEach(method => {
    const originalMethod = baseLogger[method as keyof Logger].bind(baseLogger);
    
    rateLimitedLogger[method] = function (message: string, ...args: unknown[]) {
      const key = `${method}:${message}`;
      const now = Date.now();
      
      let entry = logCounts.get(key);
      
      if (!entry || now > entry.resetTime) {
        entry = { count: 0, resetTime: now + windowMs };
        logCounts.set(key, entry);
      }
      
      if (entry.count < maxLogs) {
        entry.count++;
        return originalMethod(message, ...args);
      }
      
      // Silently drop the log if rate limit exceeded
    };
  });

  return rateLimitedLogger;
}

/**
 * Log context manager for correlation IDs
 */
export class LogContext {
  private static contexts = new Map<string, Record<string, unknown>>();

  static set(key: string, context: Record<string, unknown>): void {
    this.contexts.set(key, context);
  }

  static get(key: string): Record<string, unknown> | undefined {
    return this.contexts.get(key);
  }

  static delete(key: string): void {
    this.contexts.delete(key);
  }

  static withContext<T>(
    key: string,
    context: Record<string, unknown>,
    fn: () => T | Promise<T>
  ): T | Promise<T> {
    this.set(key, context);
    
    try {
      const result = fn();
      
      if (result instanceof Promise) {
        return result.finally(() => this.delete(key));
      }
      
      this.delete(key);
      return result;
    } catch (error) {
      this.delete(key);
      throw error;
    }
  }
}
