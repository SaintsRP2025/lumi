import pino from 'pino';
import { config } from '@lumi/config';

const isDevelopment = config.app.nodeEnv === 'development';

// Create base logger configuration
const loggerConfig: pino.LoggerOptions = {
  level: config.app.logLevel,
  name: 'lumi-bot',
  ...(isDevelopment && {
    transport: {
      target: 'pino-pretty',
      options: {
        colorize: true,
        translateTime: 'HH:MM:ss',
        ignore: 'pid,hostname',
      },
    },
  }),
};

// Create base logger
const baseLogger = pino(loggerConfig);

/**
 * Create a child logger with a specific component name
 */
export function createLogger(component: string) {
  return baseLogger.child({ component });
}

export { baseLogger as logger };
