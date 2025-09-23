import { PremiumTier } from '@prisma/client';
import { PREMIUM_TIERS, PATTERNS, DISCORD_LIMITS } from '../constants';

/**
 * Format a user mention
 */
export function formatUser(userId: string): string {
  return `<@${userId}>`;
}

/**
 * Format a channel mention
 */
export function formatChannel(channelId: string): string {
  return `<#${channelId}>`;
}

/**
 * Format a role mention
 */
export function formatRole(roleId: string): string {
  return `<@&${roleId}>`;
}

/**
 * Format a timestamp for Discord
 */
export function formatTimestamp(date: Date, style: 't' | 'T' | 'd' | 'D' | 'f' | 'F' | 'R' = 'F'): string {
  return `<t:${Math.floor(date.getTime() / 1000)}:${style}>`;
}

/**
 * Escape Discord markdown
 */
export function escapeMarkdown(text: string): string {
  return text.replace(/([*_`~\\|])/g, '\\$1');
}

/**
 * Truncate text to fit Discord limits
 */
export function truncateText(text: string, maxLength: number = DISCORD_LIMITS.MESSAGE_LENGTH): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength - 3) + '...';
}

/**
 * Validate Discord ID
 */
export function isValidDiscordId(id: string): boolean {
  return PATTERNS.DISCORD_ID.test(id);
}

/**
 * Validate hex color
 */
export function isValidHexColor(color: string): boolean {
  return PATTERNS.HEX_COLOR.test(color);
}

/**
 * Validate time format (HH:MM)
 */
export function isValidTime(time: string): boolean {
  return PATTERNS.TIME.test(time);
}

/**
 * Generate a random string
 */
export function generateRandomString(length: number = 16): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

/**
 * Generate a ticket ID
 */
export function generateTicketId(category: string, increment: number): string {
  const categorySlug = category.toLowerCase().replace(/[^a-z0-9]/g, '');
  return `${categorySlug}-${increment.toString().padStart(4, '0')}`;
}

/**
 * Calculate XP required for a level
 */
export function getXpForLevel(level: number): number {
  if (level <= 0) return 0;
  return Math.floor(100 * Math.pow(1.2, level - 1));
}

/**
 * Calculate level from total XP
 */
export function getLevelFromXp(xp: number): number {
  let level = 0;
  let totalXp = 0;
  
  while (totalXp <= xp) {
    level++;
    totalXp += getXpForLevel(level);
  }
  
  return Math.max(0, level - 1);
}

/**
 * Calculate XP progress in current level
 */
export function getXpProgress(xp: number): { level: number; currentXp: number; requiredXp: number; percentage: number } {
  const level = getLevelFromXp(xp);
  const currentLevelXp = getXpForLevel(level);
  const nextLevelXp = getXpForLevel(level + 1);
  const currentXp = level === 0 ? xp : xp - getTotalXpForLevel(level);
  
  return {
    level,
    currentXp,
    requiredXp: nextLevelXp,
    percentage: Math.round((currentXp / nextLevelXp) * 100),
  };
}

/**
 * Get total XP required to reach a level
 */
export function getTotalXpForLevel(level: number): number {
  let totalXp = 0;
  for (let i = 1; i <= level; i++) {
    totalXp += getXpForLevel(i);
  }
  return totalXp;
}

/**
 * Format duration in seconds to human-readable string
 */
export function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
  if (seconds < 86400) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${hours}h ${minutes}m`;
  }
  
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  return `${days}d ${hours}h`;
}

/**
 * Parse duration string to seconds
 */
export function parseDuration(duration: string): number {
  const matches = duration.match(/(\d+)([smhd])/g);
  if (!matches) return 0;
  
  let seconds = 0;
  for (const match of matches) {
    const value = parseInt(match.slice(0, -1));
    const unit = match.slice(-1);
    
    switch (unit) {
      case 's':
        seconds += value;
        break;
      case 'm':
        seconds += value * 60;
        break;
      case 'h':
        seconds += value * 3600;
        break;
      case 'd':
        seconds += value * 86400;
        break;
    }
  }
  
  return seconds;
}

/**
 * Check if a feature is available for a premium tier
 */
export function hasFeature(tier: PremiumTier, feature: string): boolean {
  return PREMIUM_TIERS[tier].features.includes(feature);
}

/**
 * Check if a limit is exceeded for a premium tier
 */
export function isLimitExceeded(tier: PremiumTier, type: keyof typeof PREMIUM_TIERS[PremiumTier], current: number): boolean {
  const limit = PREMIUM_TIERS[tier][type] as number | null;
  return limit !== null && current >= limit;
}

/**
 * Get user avatar URL
 */
export function getUserAvatarUrl(userId: string, avatarHash?: string, size: number = 256): string {
  if (!avatarHash) {
    // Default Discord avatar
    const defaultAvatarNumber = (BigInt(userId) >> BigInt(22)) % BigInt(6);
    return `https://cdn.discordapp.com/embed/avatars/${defaultAvatarNumber}.png`;
  }
  
  const format = avatarHash.startsWith('a_') ? 'gif' : 'png';
  return `https://cdn.discordapp.com/avatars/${userId}/${avatarHash}.${format}?size=${size}`;
}

/**
 * Get guild icon URL
 */
export function getGuildIconUrl(guildId: string, iconHash?: string, size: number = 256): string {
  if (!iconHash) return '';
  
  const format = iconHash.startsWith('a_') ? 'gif' : 'png';
  return `https://cdn.discordapp.com/icons/${guildId}/${iconHash}.${format}?size=${size}`;
}

/**
 * Chunk an array into smaller arrays
 */
export function chunkArray<T>(array: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < array.length; i += size) {
    chunks.push(array.slice(i, i + size));
  }
  return chunks;
}

/**
 * Sleep for a given number of milliseconds
 */
export function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Retry a function with exponential backoff
 */
export async function retry<T>(
  fn: () => Promise<T>,
  maxAttempts: number = 3,
  baseDelay: number = 1000
): Promise<T> {
  let lastError: Error;
  
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error as Error;
      
      if (attempt === maxAttempts) {
        throw lastError;
      }
      
      const delay = baseDelay * Math.pow(2, attempt - 1);
      await sleep(delay);
    }
  }
  
  throw lastError!;
}

/**
 * Deep clone an object
 */
export function deepClone<T>(obj: T): T {
  if (obj === null || typeof obj !== 'object') return obj;
  if (obj instanceof Date) return new Date(obj.getTime()) as T;
  if (obj instanceof Array) return obj.map(item => deepClone(item)) as T;
  if (typeof obj === 'object') {
    const cloned = {} as T;
    for (const key in obj) {
      cloned[key] = deepClone(obj[key]);
    }
    return cloned;
  }
  return obj;
}

/**
 * Check if two objects are deeply equal
 */
export function deepEqual(obj1: unknown, obj2: unknown): boolean {
  if (obj1 === obj2) return true;
  
  if (obj1 === null || obj2 === null) return false;
  if (typeof obj1 !== typeof obj2) return false;
  
  if (typeof obj1 === 'object') {
    const keys1 = Object.keys(obj1 as object);
    const keys2 = Object.keys(obj2 as object);
    
    if (keys1.length !== keys2.length) return false;
    
    for (const key of keys1) {
      if (!keys2.includes(key)) return false;
      if (!deepEqual((obj1 as any)[key], (obj2 as any)[key])) return false;
    }
    
    return true;
  }
  
  return false;
}

/**
 * Sanitize input for logging (remove sensitive data)
 */
export function sanitizeForLogging(obj: unknown): unknown {
  if (typeof obj !== 'object' || obj === null) return obj;
  
  const sensitiveKeys = ['password', 'token', 'secret', 'key', 'authorization', 'cookie'];
  const sanitized = { ...obj } as any;
  
  for (const key in sanitized) {
    if (sensitiveKeys.some(sensitive => key.toLowerCase().includes(sensitive))) {
      sanitized[key] = '[REDACTED]';
    } else if (typeof sanitized[key] === 'object') {
      sanitized[key] = sanitizeForLogging(sanitized[key]);
    }
  }
  
  return sanitized;
}

/**
 * Create a safe string for use in filenames
 */
export function safeFilename(input: string): string {
  return input
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, '') // Remove invalid characters
    .replace(/\s+/g, '_') // Replace spaces with underscores
    .substring(0, 255); // Limit length
}

/**
 * Convert bytes to human-readable size
 */
export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}

/**
 * Validate and normalize a hex color
 */
export function normalizeColor(color: string): string {
  // Remove # if present
  color = color.replace('#', '');
  
  // Expand 3-digit hex to 6-digit
  if (color.length === 3) {
    color = color.split('').map(char => char + char).join('');
  }
  
  // Validate and return with #
  if (/^[0-9a-fA-F]{6}$/.test(color)) {
    return `#${color.toUpperCase()}`;
  }
  
  throw new Error(`Invalid hex color: ${color}`);
}
