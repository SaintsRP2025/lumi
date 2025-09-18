/**
 * Zod validators for API requests and data validation
 */

import { z } from 'zod';
import { schemas } from '../utils/validation.js';

// ===== Common Validators =====

/**
 * Guild ID parameter validator
 */
export const guildIdSchema = z.object({
  guildId: schemas.snowflake,
});

/**
 * User ID parameter validator
 */
export const userIdSchema = z.object({
  userId: schemas.snowflake,
});

/**
 * Pagination query validator
 */
export const paginationSchema = schemas.pagination;

/**
 * Date range validator
 */
export const dateRangeSchema = schemas.dateRange;

// ===== Ticket System Validators =====

/**
 * Create ticket request validator
 */
export const createTicketSchema = z.object({
  categoryId: schemas.snowflake,
  subject: z.string().min(1).max(256).optional(),
  message: z.string().min(1).max(2000).optional(),
});

/**
 * Update ticket request validator
 */
export const updateTicketSchema = z.object({
  status: z.enum(['OPEN', 'CLAIMED', 'PENDING_CLOSE', 'CLOSED', 'ARCHIVED']).optional(),
  priority: z.enum(['LOW', 'NORMAL', 'HIGH', 'URGENT']).optional(),
  subject: z.string().min(1).max(256).optional(),
  tags: z.array(schemas.tag).max(10).optional(),
});

/**
 * Ticket feedback validator
 */
export const ticketFeedbackSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().max(1000).optional(),
  categories: z.array(z.string().max(50)).max(5).optional(),
});

/**
 * Ticket category validator
 */
export const ticketCategorySchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  emoji: z.string().max(10).optional(),
  prefix: z.string().min(1).max(20).optional(),
  categoryChannelId: schemas.snowflake.optional(),
  logChannelId: schemas.snowflake.optional(),
  welcomeMessage: z.string().max(2000).optional(),
  enableFeedback: z.boolean().default(true),
  sendOpenDm: z.boolean().default(false),
  sendCloseDm: z.boolean().default(false),
  supportRoleIds: schemas.roleIds.default([]),
  enabled: z.boolean().default(true),
});

/**
 * Ticket query filters
 */
export const ticketFiltersSchema = z.object({
  status: z.enum(['OPEN', 'CLAIMED', 'PENDING_CLOSE', 'CLOSED', 'ARCHIVED']).optional(),
  priority: z.enum(['LOW', 'NORMAL', 'HIGH', 'URGENT']).optional(),
  categoryId: schemas.snowflake.optional(),
  creatorId: schemas.snowflake.optional(),
  claimerId: schemas.snowflake.optional(),
  tags: z.array(schemas.tag).optional(),
  createdAfter: z.coerce.date().optional(),
  createdBefore: z.coerce.date().optional(),
});

// ===== Moderation Validators =====

/**
 * Moderation action validator
 */
export const moderationActionSchema = z.object({
  type: z.enum(['WARN', 'MUTE', 'TIMEOUT', 'KICK', 'BAN', 'SOFTBAN', 'UNBAN', 'NOTE']),
  targetId: schemas.snowflake,
  reason: z.string().max(1000).optional(),
  duration: z.number().int().min(0).max(365 * 24 * 60 * 60 * 1000).optional(), // Max 1 year
  evidence: z.record(z.unknown()).optional(),
});

/**
 * Case query filters
 */
export const caseFiltersSchema = z.object({
  type: z.enum(['WARN', 'MUTE', 'TIMEOUT', 'KICK', 'BAN', 'SOFTBAN', 'UNBAN', 'NOTE']).optional(),
  targetId: schemas.snowflake.optional(),
  issuerId: schemas.snowflake.optional(),
  active: z.boolean().optional(),
  createdAfter: z.coerce.date().optional(),
  createdBefore: z.coerce.date().optional(),
});

/**
 * AutoMod rule validator
 */
export const autoModRuleSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  enabled: z.boolean().default(true),
  triggerType: z.enum(['KEYWORD', 'SPAM', 'MENTION_SPAM', 'INVITE', 'LINK', 'CAPS', 'EMOJI_SPAM', 'REPEATED_TEXT']),
  triggerConfig: z.record(z.unknown()),
  actionType: z.enum(['DELETE', 'WARN', 'MUTE', 'TIMEOUT', 'KICK', 'BAN', 'LOG_ONLY']),
  actionConfig: z.record(z.unknown()),
  exemptRoleIds: schemas.roleIds.default([]),
  exemptChannelIds: schemas.channelIds.default([]),
});

// ===== Guild Settings Validators =====

/**
 * Guild settings update validator
 */
export const guildSettingsSchema = z.object({
  prefix: z.string().min(1).max(5).optional(),
  language: z.string().min(2).max(5).optional(),
  timezone: z.string().max(50).optional(),
  
  // Ticket settings
  ticketEnabled: z.boolean().optional(),
  ticketCategoryId: schemas.snowflake.optional(),
  ticketLogChannelId: schemas.snowflake.optional(),
  ticketTranscriptChannelId: schemas.snowflake.optional(),
  useClaimButton: z.boolean().optional(),
  useCloseButton: z.boolean().optional(),
  autoCloseOnLeave: z.boolean().optional(),
  enableFeedback: z.boolean().optional(),
  
  // Work hours
  useWorkHours: z.boolean().optional(),
  workHoursStart: z.string().regex(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/).optional(),
  workHoursEnd: z.string().regex(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/).optional(),
  workHoursDays: z.array(z.number().int().min(0).max(6)).max(7).optional(),
  outOfHoursMessage: z.string().max(2000).optional(),
  
  // Moderation settings
  moderationEnabled: z.boolean().optional(),
  moderationLogChannelId: schemas.snowflake.optional(),
  autoModEnabled: z.boolean().optional(),
  filterInvites: z.boolean().optional(),
  filterLinks: z.boolean().optional(),
  filterSpam: z.boolean().optional(),
  filterCaps: z.boolean().optional(),
  filterEmojis: z.boolean().optional(),
  capsPercentage: z.number().int().min(0).max(100).optional(),
  maxEmojis: z.number().int().min(1).max(25).optional(),
  
  // Role settings
  adminRoleIds: schemas.roleIds.optional(),
  moderatorRoleIds: schemas.roleIds.optional(),
  supportRoleIds: schemas.roleIds.optional(),
  muteRoleId: schemas.snowflake.optional(),
  
  // Appearance
  primaryColor: schemas.hexColor.optional(),
  successColor: schemas.hexColor.optional(),
  warningColor: schemas.hexColor.optional(),
  errorColor: schemas.hexColor.optional(),
  footerText: z.string().max(200).optional(),
  footerIconUrl: schemas.url.optional(),
  authorName: z.string().max(100).optional(),
  authorIconUrl: schemas.url.optional(),
  
  // Messages
  welcomeMessage: z.string().max(2000).optional(),
  closeConfirmationMessage: z.string().max(2000).optional(),
  feedbackMessage: z.string().max(2000).optional(),
});

// ===== Premium Validators =====

/**
 * Premium entitlement validator
 */
export const premiumEntitlementSchema = z.object({
  plan: z.enum(['FREE', 'PRO', 'ENTERPRISE']),
  status: z.enum(['ACTIVE', 'CANCELLED', 'EXPIRED', 'SUSPENDED']).optional(),
  expiresAt: z.coerce.date().optional(),
});

// ===== API Key Validators =====

/**
 * API key creation validator
 */
export const createApiKeySchema = z.object({
  name: z.string().min(1).max(100),
  scopes: z.array(z.string()).min(1).max(20),
  guildIds: z.array(schemas.snowflake).max(100).default([]),
  expiresAt: z.coerce.date().optional(),
});

/**
 * API key update validator
 */
export const updateApiKeySchema = z.object({
  name: z.string().min(1).max(100).optional(),
  enabled: z.boolean().optional(),
  expiresAt: z.coerce.date().optional(),
});

// ===== Search and Filter Validators =====

/**
 * Search query validator
 */
export const searchQuerySchema = z.object({
  q: z.string().min(1).max(200).optional(),
  sortBy: z.string().max(50).optional(),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
}).merge(paginationSchema);

/**
 * Audit log filters
 */
export const auditLogFiltersSchema = z.object({
  action: z.string().max(50).optional(),
  actorId: schemas.snowflake.optional(),
  targetId: schemas.snowflake.optional(),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
}).merge(paginationSchema);

// ===== File Upload Validators =====

/**
 * File upload validator
 */
export const fileUploadSchema = z.object({
  filename: z.string().min(1).max(255),
  mimetype: z.string().min(1).max(100),
  size: z.number().int().min(1).max(10 * 1024 * 1024), // 10MB max
});

// ===== Webhook Validators =====

/**
 * Webhook payload validator (for external integrations)
 */
export const webhookPayloadSchema = z.object({
  event: z.string().min(1).max(100),
  guildId: schemas.snowflake,
  data: z.record(z.unknown()),
  timestamp: z.coerce.date(),
  signature: z.string().optional(),
});

// ===== Export all validators =====
export {
  schemas,
  z,
};
