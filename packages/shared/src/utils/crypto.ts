/**
 * Cryptographic utilities
 */

import { randomBytes, createHash, createHmac, timingSafeEqual } from 'crypto';

/**
 * Generate a cryptographically secure random string
 */
export function generateSecureToken(length = 32): string {
  return randomBytes(length).toString('hex');
}

/**
 * Generate a secure API key with prefix
 */
export function generateApiKey(prefix = 'lumi_', length = 32): string {
  const token = generateSecureToken(length);
  return `${prefix}${token}`;
}

/**
 * Hash a string using SHA-256
 */
export function hashString(input: string): string {
  return createHash('sha256').update(input).digest('hex');
}

/**
 * Hash a string with salt using SHA-256
 */
export function hashWithSalt(input: string, salt?: string): { hash: string; salt: string } {
  const actualSalt = salt || generateSecureToken(16);
  const hash = createHash('sha256').update(input + actualSalt).digest('hex');
  return { hash, salt: actualSalt };
}

/**
 * Create HMAC signature
 */
export function createSignature(data: string, secret: string, algorithm = 'sha256'): string {
  return createHmac(algorithm, secret).update(data).digest('hex');
}

/**
 * Verify HMAC signature with timing-safe comparison
 */
export function verifySignature(
  data: string,
  signature: string,
  secret: string,
  algorithm = 'sha256'
): boolean {
  const expectedSignature = createSignature(data, secret, algorithm);
  
  if (signature.length !== expectedSignature.length) {
    return false;
  }
  
  return timingSafeEqual(
    Buffer.from(signature, 'hex'),
    Buffer.from(expectedSignature, 'hex')
  );
}

/**
 * Generate a UUID v4
 */
export function generateUUID(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

/**
 * Generate a short unique ID (base62)
 */
export function generateShortId(length = 8): string {
  const charset = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  
  for (let i = 0; i < length; i++) {
    result += charset.charAt(Math.floor(Math.random() * charset.length));
  }
  
  return result;
}

/**
 * Generate a numeric ID
 */
export function generateNumericId(length = 6): string {
  let result = '';
  
  for (let i = 0; i < length; i++) {
    result += Math.floor(Math.random() * 10).toString();
  }
  
  return result;
}

/**
 * Constant-time string comparison
 */
export function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) {
    return false;
  }
  
  return timingSafeEqual(Buffer.from(a), Buffer.from(b));
}

/**
 * Simple XOR encryption/decryption (for obfuscation, not security)
 */
export function xorCipher(input: string, key: string): string {
  let result = '';
  
  for (let i = 0; i < input.length; i++) {
    const charCode = input.charCodeAt(i) ^ key.charCodeAt(i % key.length);
    result += String.fromCharCode(charCode);
  }
  
  return result;
}

/**
 * Base64 encode
 */
export function base64Encode(input: string): string {
  return Buffer.from(input, 'utf8').toString('base64');
}

/**
 * Base64 decode
 */
export function base64Decode(input: string): string {
  return Buffer.from(input, 'base64').toString('utf8');
}

/**
 * URL-safe base64 encode
 */
export function base64UrlEncode(input: string): string {
  return base64Encode(input)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '');
}

/**
 * URL-safe base64 decode
 */
export function base64UrlDecode(input: string): string {
  // Add padding if needed
  const padded = input + '='.repeat((4 - (input.length % 4)) % 4);
  
  return base64Decode(
    padded
      .replace(/-/g, '+')
      .replace(/_/g, '/')
  );
}

/**
 * Hash password using a simple algorithm (for demo purposes)
 * In production, use bcrypt or similar
 */
export function hashPassword(password: string): string {
  const salt = generateSecureToken(16);
  const hash = createHash('sha512').update(password + salt).digest('hex');
  return `${salt}:${hash}`;
}

/**
 * Verify password against hash
 */
export function verifyPassword(password: string, hash: string): boolean {
  const [salt, expectedHash] = hash.split(':');
  if (!salt || !expectedHash) return false;
  
  const actualHash = createHash('sha512').update(password + salt).digest('hex');
  return constantTimeEqual(actualHash, expectedHash);
}

/**
 * Mask sensitive data for logging
 */
export function maskSensitiveData(
  data: string,
  visibleChars = 4,
  maskChar = '*'
): string {
  if (data.length <= visibleChars * 2) {
    return maskChar.repeat(data.length);
  }
  
  const start = data.slice(0, visibleChars);
  const end = data.slice(-visibleChars);
  const middle = maskChar.repeat(data.length - (visibleChars * 2));
  
  return `${start}${middle}${end}`;
}

/**
 * Generate a checksum for data integrity
 */
export function generateChecksum(data: string, algorithm = 'md5'): string {
  return createHash(algorithm).update(data).digest('hex');
}

/**
 * Verify data integrity using checksum
 */
export function verifyChecksum(
  data: string,
  expectedChecksum: string,
  algorithm = 'md5'
): boolean {
  const actualChecksum = generateChecksum(data, algorithm);
  return constantTimeEqual(actualChecksum, expectedChecksum);
}

/**
 * Create a rate limiting token bucket
 */
export class TokenBucket {
  private tokens: number;
  private lastRefill: number;

  constructor(
    private capacity: number,
    private refillRate: number,
    private refillPeriod: number = 1000 // 1 second
  ) {
    this.tokens = capacity;
    this.lastRefill = Date.now();
  }

  /**
   * Try to consume tokens
   */
  consume(tokens = 1): boolean {
    this.refill();
    
    if (this.tokens >= tokens) {
      this.tokens -= tokens;
      return true;
    }
    
    return false;
  }

  /**
   * Get current token count
   */
  getTokens(): number {
    this.refill();
    return this.tokens;
  }

  /**
   * Refill tokens based on time elapsed
   */
  private refill(): void {
    const now = Date.now();
    const timePassed = now - this.lastRefill;
    const tokensToAdd = Math.floor((timePassed / this.refillPeriod) * this.refillRate);
    
    if (tokensToAdd > 0) {
      this.tokens = Math.min(this.capacity, this.tokens + tokensToAdd);
      this.lastRefill = now;
    }
  }
}

/**
 * Simple rate limiter using sliding window
 */
export class SlidingWindowRateLimit {
  private windows = new Map<string, number[]>();

  constructor(
    private maxRequests: number,
    private windowMs: number
  ) {}

  /**
   * Check if request is allowed
   */
  isAllowed(key: string): boolean {
    const now = Date.now();
    const window = this.windows.get(key) || [];
    
    // Remove old entries
    const cutoff = now - this.windowMs;
    const validEntries = window.filter(timestamp => timestamp > cutoff);
    
    if (validEntries.length < this.maxRequests) {
      validEntries.push(now);
      this.windows.set(key, validEntries);
      return true;
    }
    
    this.windows.set(key, validEntries);
    return false;
  }

  /**
   * Get remaining requests for key
   */
  getRemaining(key: string): number {
    const now = Date.now();
    const window = this.windows.get(key) || [];
    const cutoff = now - this.windowMs;
    const validEntries = window.filter(timestamp => timestamp > cutoff);
    
    return Math.max(0, this.maxRequests - validEntries.length);
  }

  /**
   * Clear all windows (for cleanup)
   */
  clear(): void {
    this.windows.clear();
  }
}
