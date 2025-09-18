/**
 * Time and date utility functions
 */

import { TIME } from '@lumi/config';

/**
 * Format duration in milliseconds to human-readable string
 */
export function formatDuration(ms: number, precision = 2): string {
  if (ms < TIME.SECOND) return `${ms}ms`;
  
  const units = [
    { name: 'year', value: TIME.YEAR },
    { name: 'month', value: TIME.MONTH },
    { name: 'week', value: TIME.WEEK },
    { name: 'day', value: TIME.DAY },
    { name: 'hour', value: TIME.HOUR },
    { name: 'minute', value: TIME.MINUTE },
    { name: 'second', value: TIME.SECOND },
  ];

  const result: string[] = [];
  let remaining = ms;

  for (const unit of units) {
    if (remaining >= unit.value) {
      const count = Math.floor(remaining / unit.value);
      remaining %= unit.value;
      result.push(`${count} ${unit.name}${count !== 1 ? 's' : ''}`);
      
      if (result.length >= precision) break;
    }
  }

  if (result.length === 0) return '0 seconds';
  return result.join(', ');
}

/**
 * Format duration in a compact format (e.g., "2h 30m")
 */
export function formatDurationCompact(ms: number): string {
  if (ms < TIME.SECOND) return `${ms}ms`;
  
  const units = [
    { symbol: 'y', value: TIME.YEAR },
    { symbol: 'M', value: TIME.MONTH },
    { symbol: 'w', value: TIME.WEEK },
    { symbol: 'd', value: TIME.DAY },
    { symbol: 'h', value: TIME.HOUR },
    { symbol: 'm', value: TIME.MINUTE },
    { symbol: 's', value: TIME.SECOND },
  ];

  const result: string[] = [];
  let remaining = ms;

  for (const unit of units) {
    if (remaining >= unit.value) {
      const count = Math.floor(remaining / unit.value);
      remaining %= unit.value;
      result.push(`${count}${unit.symbol}`);
      
      if (result.length >= 2) break;
    }
  }

  return result.join(' ') || '0s';
}

/**
 * Parse duration string to milliseconds (e.g., "1h 30m" -> 5400000)
 */
export function parseDuration(duration: string): number {
  const regex = /(\d+)\s*([smhdwMy])/g;
  const units: Record<string, number> = {
    's': TIME.SECOND,
    'm': TIME.MINUTE,
    'h': TIME.HOUR,
    'd': TIME.DAY,
    'w': TIME.WEEK,
    'M': TIME.MONTH,
    'y': TIME.YEAR,
  };

  let total = 0;
  let match;

  while ((match = regex.exec(duration)) !== null) {
    const value = parseInt(match[1], 10);
    const unit = match[2];
    total += value * (units[unit] || 0);
  }

  return total;
}

/**
 * Format relative time (e.g., "2 hours ago", "in 3 days")
 */
export function formatRelativeTime(date: Date, now = new Date()): string {
  const diff = date.getTime() - now.getTime();
  const absDiff = Math.abs(diff);
  const future = diff > 0;

  const units = [
    { name: 'year', value: TIME.YEAR },
    { name: 'month', value: TIME.MONTH },
    { name: 'week', value: TIME.WEEK },
    { name: 'day', value: TIME.DAY },
    { name: 'hour', value: TIME.HOUR },
    { name: 'minute', value: TIME.MINUTE },
    { name: 'second', value: TIME.SECOND },
  ];

  for (const unit of units) {
    if (absDiff >= unit.value) {
      const count = Math.floor(absDiff / unit.value);
      const unitName = count === 1 ? unit.name : `${unit.name}s`;
      return future ? `in ${count} ${unitName}` : `${count} ${unitName} ago`;
    }
  }

  return 'just now';
}

/**
 * Check if date is today
 */
export function isToday(date: Date, timezone?: string): boolean {
  const today = timezone ? new Date().toLocaleDateString('en-US', { timeZone: timezone }) : new Date().toDateString();
  const targetDate = timezone ? date.toLocaleDateString('en-US', { timeZone: timezone }) : date.toDateString();
  return today === targetDate;
}

/**
 * Check if date is yesterday
 */
export function isYesterday(date: Date, timezone?: string): boolean {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = timezone ? yesterday.toLocaleDateString('en-US', { timeZone: timezone }) : yesterday.toDateString();
  const targetDate = timezone ? date.toLocaleDateString('en-US', { timeZone: timezone }) : date.toDateString();
  return yesterdayStr === targetDate;
}

/**
 * Check if date is this week
 */
export function isThisWeek(date: Date, timezone?: string): boolean {
  const now = new Date();
  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - now.getDay());
  startOfWeek.setHours(0, 0, 0, 0);

  const endOfWeek = new Date(startOfWeek);
  endOfWeek.setDate(startOfWeek.getDate() + 6);
  endOfWeek.setHours(23, 59, 59, 999);

  return date >= startOfWeek && date <= endOfWeek;
}

/**
 * Get start of day
 */
export function startOfDay(date: Date, timezone?: string): Date {
  const result = new Date(date);
  if (timezone) {
    // Handle timezone-aware start of day
    const dateStr = date.toLocaleDateString('en-CA', { timeZone: timezone });
    return new Date(`${dateStr}T00:00:00`);
  }
  result.setHours(0, 0, 0, 0);
  return result;
}

/**
 * Get end of day
 */
export function endOfDay(date: Date, timezone?: string): Date {
  const result = new Date(date);
  if (timezone) {
    // Handle timezone-aware end of day
    const dateStr = date.toLocaleDateString('en-CA', { timeZone: timezone });
    return new Date(`${dateStr}T23:59:59.999`);
  }
  result.setHours(23, 59, 59, 999);
  return result;
}

/**
 * Get start of week (Sunday)
 */
export function startOfWeek(date: Date): Date {
  const result = new Date(date);
  result.setDate(date.getDate() - date.getDay());
  result.setHours(0, 0, 0, 0);
  return result;
}

/**
 * Get end of week (Saturday)
 */
export function endOfWeek(date: Date): Date {
  const result = new Date(date);
  result.setDate(date.getDate() - date.getDay() + 6);
  result.setHours(23, 59, 59, 999);
  return result;
}

/**
 * Get start of month
 */
export function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

/**
 * Get end of month
 */
export function endOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59, 999);
}

/**
 * Add time to date
 */
export function addTime(date: Date, amount: number, unit: 'ms' | 's' | 'm' | 'h' | 'd' | 'w' | 'M' | 'y'): Date {
  const result = new Date(date);
  
  switch (unit) {
    case 'ms':
      result.setTime(result.getTime() + amount);
      break;
    case 's':
      result.setTime(result.getTime() + amount * TIME.SECOND);
      break;
    case 'm':
      result.setTime(result.getTime() + amount * TIME.MINUTE);
      break;
    case 'h':
      result.setTime(result.getTime() + amount * TIME.HOUR);
      break;
    case 'd':
      result.setDate(result.getDate() + amount);
      break;
    case 'w':
      result.setDate(result.getDate() + amount * 7);
      break;
    case 'M':
      result.setMonth(result.getMonth() + amount);
      break;
    case 'y':
      result.setFullYear(result.getFullYear() + amount);
      break;
  }
  
  return result;
}

/**
 * Subtract time from date
 */
export function subtractTime(date: Date, amount: number, unit: 'ms' | 's' | 'm' | 'h' | 'd' | 'w' | 'M' | 'y'): Date {
  return addTime(date, -amount, unit);
}

/**
 * Format date for different contexts
 */
export function formatDate(date: Date, format: 'short' | 'medium' | 'long' | 'iso' = 'medium'): string {
  switch (format) {
    case 'short':
      return date.toLocaleDateString();
    case 'medium':
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
    case 'long':
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    case 'iso':
      return date.toISOString();
    default:
      return date.toString();
  }
}

/**
 * Check if time is within work hours
 */
export function isWithinWorkHours(
  date: Date,
  workHours: { start: string; end: string },
  timezone = 'UTC'
): boolean {
  const timeStr = date.toLocaleTimeString('en-US', {
    timeZone: timezone,
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
  });

  return timeStr >= workHours.start && timeStr <= workHours.end;
}

/**
 * Get timezone offset in minutes
 */
export function getTimezoneOffset(timezone: string): number {
  const date = new Date();
  const utc = date.getTime() + date.getTimezoneOffset() * 60000;
  const targetTime = new Date(utc + getTimezoneOffsetMs(timezone));
  return targetTime.getTimezoneOffset();
}

/**
 * Get timezone offset in milliseconds
 */
function getTimezoneOffsetMs(timezone: string): number {
  const date = new Date();
  const localTime = date.getTime();
  const localOffset = date.getTimezoneOffset() * 60000;
  const utc = localTime + localOffset;
  
  const targetDate = new Date(date.toLocaleString('en-US', { timeZone: timezone }));
  const targetTime = targetDate.getTime();
  
  return targetTime - utc;
}

/**
 * Sleep for specified milliseconds (Promise-based)
 */
export function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Create a timeout promise that rejects after specified time
 */
export function timeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  const timeoutPromise = new Promise<never>((_, reject) => {
    setTimeout(() => reject(new Error(`Timeout after ${ms}ms`)), ms);
  });

  return Promise.race([promise, timeoutPromise]);
}

/**
 * Retry a function with exponential backoff
 */
export async function retry<T>(
  fn: () => Promise<T>,
  options: {
    attempts?: number;
    delay?: number;
    maxDelay?: number;
    exponential?: boolean;
  } = {}
): Promise<T> {
  const {
    attempts = 3,
    delay = 1000,
    maxDelay = 30000,
    exponential = true,
  } = options;

  let lastError: Error;

  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error as Error;
      
      if (i === attempts - 1) break;
      
      const currentDelay = exponential 
        ? Math.min(delay * Math.pow(2, i), maxDelay)
        : delay;
      
      await sleep(currentDelay);
    }
  }

  throw lastError!;
}
