/**
 * Validation utility functions
 */

import { z } from 'zod';
import type { ValidationResult, ValidationError } from '../types/index.js';

/**
 * Validate data against a Zod schema
 */
export function validateData<T>(schema: z.ZodSchema<T>, data: unknown): ValidationResult {
  try {
    const result = schema.parse(data);
    return {
      success: true,
      errors: [],
      data: result,
    };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return {
        success: false,
        errors: error.errors.map(err => ({
          field: err.path.join('.'),
          message: err.message,
          code: err.code,
          value: err.input,
        })),
      };
    }
    
    return {
      success: false,
      errors: [{
        field: 'unknown',
        message: 'Validation failed',
        code: 'unknown',
      }],
    };
  }
}

/**
 * Common validation schemas
 */
export const schemas = {
  /**
   * Discord snowflake ID
   */
  snowflake: z.string().regex(/^\d{17,19}$/, 'Invalid Discord ID'),

  /**
   * Hex color code
   */
  hexColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Invalid hex color'),

  /**
   * URL validation
   */
  url: z.string().url('Invalid URL'),

  /**
   * Email validation
   */
  email: z.string().email('Invalid email address'),

  /**
   * Username validation (3-32 characters, alphanumeric + underscores)
   */
  username: z.string()
    .min(3, 'Username must be at least 3 characters')
    .max(32, 'Username must be at most 32 characters')
    .regex(/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores'),

  /**
   * Password validation
   */
  password: z.string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password must be at most 128 characters')
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, 'Password must contain at least one lowercase letter, one uppercase letter, and one number'),

  /**
   * Ticket title validation
   */
  ticketTitle: z.string()
    .min(1, 'Title is required')
    .max(256, 'Title must be at most 256 characters')
    .regex(/^[^\r\n]+$/, 'Title cannot contain line breaks'),

  /**
   * Message content validation
   */
  messageContent: z.string()
    .min(1, 'Message cannot be empty')
    .max(2000, 'Message must be at most 2000 characters'),

  /**
   * Pagination parameters
   */
  pagination: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
  }),

  /**
   * Date range validation
   */
  dateRange: z.object({
    start: z.coerce.date(),
    end: z.coerce.date(),
  }).refine(data => data.start <= data.end, {
    message: 'Start date must be before end date',
    path: ['end'],
  }),

  /**
   * Duration in milliseconds
   */
  duration: z.number().int().min(0).max(365 * 24 * 60 * 60 * 1000), // Max 1 year

  /**
   * Tag validation (for tickets, etc.)
   */
  tag: z.string()
    .min(1, 'Tag cannot be empty')
    .max(50, 'Tag must be at most 50 characters')
    .regex(/^[a-zA-Z0-9-_]+$/, 'Tag can only contain letters, numbers, hyphens, and underscores'),

  /**
   * Role ID list
   */
  roleIds: z.array(z.string().regex(/^\d{17,19}$/, 'Invalid role ID')).max(25, 'Too many roles'),

  /**
   * Channel ID list
   */
  channelIds: z.array(z.string().regex(/^\d{17,19}$/, 'Invalid channel ID')).max(25, 'Too many channels'),
};

/**
 * Validate Discord snowflake ID
 */
export function isValidSnowflake(id: string): boolean {
  return /^\d{17,19}$/.test(id);
}

/**
 * Validate hex color
 */
export function isValidHexColor(color: string): boolean {
  return /^#[0-9A-Fa-f]{6}$/.test(color);
}

/**
 * Validate URL
 */
export function isValidUrl(url: string): boolean {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

/**
 * Validate email address
 */
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Sanitize string input
 */
export function sanitizeString(input: string, options: {
  maxLength?: number;
  allowNewlines?: boolean;
  trim?: boolean;
} = {}): string {
  const {
    maxLength = 2000,
    allowNewlines = true,
    trim = true,
  } = options;

  let result = input;

  if (trim) {
    result = result.trim();
  }

  if (!allowNewlines) {
    result = result.replace(/[\r\n]/g, ' ');
  }

  if (result.length > maxLength) {
    result = result.slice(0, maxLength);
  }

  return result;
}

/**
 * Validate and parse JSON
 */
export function validateJson<T = unknown>(input: string): { success: true; data: T } | { success: false; error: string } {
  try {
    const data = JSON.parse(input) as T;
    return { success: true, data };
  } catch (error) {
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Invalid JSON' 
    };
  }
}

/**
 * Validate array of strings
 */
export function validateStringArray(
  input: unknown,
  options: {
    minLength?: number;
    maxLength?: number;
    maxItems?: number;
    allowEmpty?: boolean;
  } = {}
): string[] | null {
  const {
    minLength = 0,
    maxLength = 100,
    maxItems = 25,
    allowEmpty = false,
  } = options;

  if (!Array.isArray(input)) return null;

  if (input.length > maxItems) return null;

  for (const item of input) {
    if (typeof item !== 'string') return null;
    if (!allowEmpty && item.length === 0) return null;
    if (item.length < minLength || item.length > maxLength) return null;
  }

  return input as string[];
}

/**
 * Validate numeric range
 */
export function isInRange(value: number, min: number, max: number): boolean {
  return value >= min && value <= max;
}

/**
 * Validate file extension
 */
export function hasValidExtension(filename: string, allowedExtensions: string[]): boolean {
  const extension = filename.toLowerCase().split('.').pop();
  return extension ? allowedExtensions.includes(`.${extension}`) : false;
}

/**
 * Validate MIME type
 */
export function hasValidMimeType(mimeType: string, allowedTypes: string[]): boolean {
  return allowedTypes.includes(mimeType.toLowerCase());
}

/**
 * Rate limit key validation
 */
export function createRateLimitKey(prefix: string, identifier: string): string {
  const sanitizedPrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '');
  const sanitizedId = identifier.replace(/[^a-zA-Z0-9_-]/g, '');
  return `${sanitizedPrefix}:${sanitizedId}`;
}

/**
 * Validate cron expression (basic validation)
 */
export function isValidCron(expression: string): boolean {
  const parts = expression.split(' ');
  if (parts.length !== 5 && parts.length !== 6) return false;

  const ranges = [
    [0, 59], // seconds (optional)
    [0, 59], // minutes
    [0, 23], // hours
    [1, 31], // day of month
    [1, 12], // month
    [0, 6],  // day of week
  ];

  const offset = parts.length === 5 ? 1 : 0;

  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    const [min, max] = ranges[i + offset];

    if (part === '*') continue;

    // Handle ranges (e.g., "1-5")
    if (part.includes('-')) {
      const [start, end] = part.split('-').map(Number);
      if (isNaN(start) || isNaN(end) || start < min || end > max || start > end) {
        return false;
      }
      continue;
    }

    // Handle lists (e.g., "1,3,5")
    if (part.includes(',')) {
      const values = part.split(',').map(Number);
      if (values.some(val => isNaN(val) || val < min || val > max)) {
        return false;
      }
      continue;
    }

    // Handle step values (e.g., "*/5")
    if (part.includes('/')) {
      const [range, step] = part.split('/');
      const stepNum = Number(step);
      if (isNaN(stepNum) || stepNum <= 0) return false;
      
      if (range !== '*') {
        const rangeNum = Number(range);
        if (isNaN(rangeNum) || rangeNum < min || rangeNum > max) {
          return false;
        }
      }
      continue;
    }

    // Handle single values
    const value = Number(part);
    if (isNaN(value) || value < min || value > max) {
      return false;
    }
  }

  return true;
}

/**
 * Combine multiple validation results
 */
export function combineValidationResults(...results: ValidationResult[]): ValidationResult {
  const errors: ValidationError[] = [];
  let hasSuccess = false;
  let combinedData: unknown;

  for (const result of results) {
    if (result.success) {
      hasSuccess = true;
      if (combinedData === undefined) {
        combinedData = result.data;
      }
    } else {
      errors.push(...result.errors);
    }
  }

  return {
    success: hasSuccess && errors.length === 0,
    errors,
    data: combinedData,
  };
}
