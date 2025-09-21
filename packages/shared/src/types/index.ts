import { z } from 'zod';
import type { 
  Guild as PrismaGuild,
  GuildSettings as PrismaGuildSettings,
  Member as PrismaMember,
  Ticket as PrismaTicket,
  TicketMessage as PrismaTicketMessage,
  ModerationCase as PrismaModerationCase,
  Entitlement as PrismaEntitlement,
  Plan as PrismaPlan,
  Job as PrismaJob,
  AuditLog as PrismaAuditLog,
  Session as PrismaSession,
  ApiKey as PrismaApiKey,
  PremiumTier,
  TicketStatus,
  TicketPriority,
  ModerationType,
  EntitlementStatus,
  JobStatus
} from '@prisma/client';

// Re-export Prisma types
export type {
  PrismaGuild,
  PrismaGuildSettings,
  PrismaMember,
  PrismaTicket,
  PrismaTicketMessage,
  PrismaModerationCase,
  PrismaEntitlement,
  PrismaPlan,
  PrismaJob,
  PrismaAuditLog,
  PrismaSession,
  PrismaApiKey,
  PremiumTier,
  TicketStatus,
  TicketPriority,
  ModerationType,
  EntitlementStatus,
  JobStatus
};

// Discord-related types
export interface DiscordUser {
  id: string;
  username: string;
  discriminator: string;
  avatar?: string;
  bot?: boolean;
  system?: boolean;
  mfa_enabled?: boolean;
  banner?: string;
  accent_color?: number;
  locale?: string;
  verified?: boolean;
  email?: string;
  flags?: number;
  premium_type?: number;
  public_flags?: number;
}

export interface DiscordGuild {
  id: string;
  name: string;
  icon?: string;
  icon_hash?: string;
  splash?: string;
  discovery_splash?: string;
  owner?: boolean;
  owner_id: string;
  permissions?: string;
  region?: string;
  afk_channel_id?: string;
  afk_timeout: number;
  widget_enabled?: boolean;
  widget_channel_id?: string;
  verification_level: number;
  default_message_notifications: number;
  explicit_content_filter: number;
  roles: DiscordRole[];
  emojis: DiscordEmoji[];
  features: string[];
  mfa_level: number;
  application_id?: string;
  system_channel_id?: string;
  system_channel_flags: number;
  rules_channel_id?: string;
  max_presences?: number;
  max_members?: number;
  vanity_url_code?: string;
  description?: string;
  banner?: string;
  premium_tier: number;
  premium_subscription_count?: number;
  preferred_locale: string;
  public_updates_channel_id?: string;
  max_video_channel_users?: number;
  approximate_member_count?: number;
  approximate_presence_count?: number;
  welcome_screen?: DiscordWelcomeScreen;
  nsfw_level: number;
  stickers?: DiscordSticker[];
  premium_progress_bar_enabled: boolean;
}

export interface DiscordRole {
  id: string;
  name: string;
  color: number;
  hoist: boolean;
  icon?: string;
  unicode_emoji?: string;
  position: number;
  permissions: string;
  managed: boolean;
  mentionable: boolean;
  tags?: DiscordRoleTags;
}

export interface DiscordRoleTags {
  bot_id?: string;
  integration_id?: string;
  premium_subscriber?: null;
  subscription_listing_id?: string;
  available_for_purchase?: null;
  guild_connections?: null;
}

export interface DiscordEmoji {
  id?: string;
  name?: string;
  roles?: string[];
  user?: DiscordUser;
  require_colons?: boolean;
  managed?: boolean;
  animated?: boolean;
  available?: boolean;
}

export interface DiscordWelcomeScreen {
  description?: string;
  welcome_channels: DiscordWelcomeScreenChannel[];
}

export interface DiscordWelcomeScreenChannel {
  channel_id: string;
  description: string;
  emoji_id?: string;
  emoji_name?: string;
}

export interface DiscordSticker {
  id: string;
  pack_id?: string;
  name: string;
  description?: string;
  tags: string;
  type: number;
  format_type: number;
  available?: boolean;
  guild_id?: string;
  user?: DiscordUser;
  sort_value?: number;
}

// Ticket system types
export const TicketCategorySchema = z.object({
  id: z.string(),
  name: z.string(),
  emoji: z.string().optional(),
  description: z.string().optional(),
  color: z.string().optional(),
  welcomeMessage: z.string().optional(),
  supportRoleIds: z.array(z.string()).default([]),
  transcriptChannelId: z.string().optional(),
  categoryChannelId: z.string().optional(),
  enableFeedback: z.boolean().default(true),
  autoClose: z.boolean().default(false),
  autoCloseTime: z.number().optional(), // in hours
  dmOnOpen: z.boolean().default(false),
  dmOnClose: z.boolean().default(false),
});

export type TicketCategory = z.infer<typeof TicketCategorySchema>;

export const TicketPanelSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  channelId: z.string(),
  messageId: z.string().optional(),
  categories: z.array(z.string()), // category IDs
  color: z.string().optional(),
  thumbnail: z.string().optional(),
  image: z.string().optional(),
  buttonStyle: z.enum(['primary', 'secondary', 'success', 'danger']).default('primary'),
  maxTicketsPerUser: z.number().default(1),
});

export type TicketPanel = z.infer<typeof TicketPanelSchema>;

// Work hours configuration
export const WorkHoursSchema = z.object({
  monday: z.object({ start: z.string(), end: z.string() }),
  tuesday: z.object({ start: z.string(), end: z.string() }),
  wednesday: z.object({ start: z.string(), end: z.string() }),
  thursday: z.object({ start: z.string(), end: z.string() }),
  friday: z.object({ start: z.string(), end: z.string() }),
  saturday: z.object({ start: z.string(), end: z.string() }),
  sunday: z.object({ start: z.string(), end: z.string() }),
});

export type WorkHours = z.infer<typeof WorkHoursSchema>;

// Leveling system types
export const LevelRoleSchema = z.object({
  level: z.number(),
  roleId: z.string(),
  remove: z.boolean().default(false), // Remove previous level roles
});

export type LevelRole = z.infer<typeof LevelRoleSchema>;

export const LevelUpMessageSchema = z.object({
  level: z.number().optional(), // If not specified, applies to all levels
  message: z.string(),
  channelId: z.string().optional(), // If not specified, uses current channel
});

export type LevelUpMessage = z.infer<typeof LevelUpMessageSchema>;

// Automod configuration
export const AutomodSettingsSchema = z.object({
  enabled: z.boolean().default(false),
  antiSpam: z.boolean().default(false),
  antiLinks: z.boolean().default(false),
  antiInvites: z.boolean().default(false),
  maxCaps: z.number().default(0), // 0 = disabled
  maxEmojis: z.number().default(0), // 0 = disabled
  bannedWords: z.array(z.string()).default([]),
  allowedLinks: z.array(z.string()).default([]),
  exemptRoleIds: z.array(z.string()).default([]),
  exemptChannelIds: z.array(z.string()).default([]),
  logChannelId: z.string().optional(),
  deleteMessage: z.boolean().default(true),
  warnUser: z.boolean().default(true),
  muteUser: z.boolean().default(false),
  muteDuration: z.number().default(600), // 10 minutes
});

export type AutomodSettings = z.infer<typeof AutomodSettingsSchema>;

// Command interaction context
export interface CommandContext {
  guildId: string;
  channelId: string;
  userId: string;
  member: DiscordUser & {
    roles: string[];
    permissions: string;
  };
  settings: PrismaGuildSettings;
  premium: boolean;
  premiumTier: PremiumTier;
}

// API response types
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T = unknown> extends ApiResponse<T[]> {
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

// Job types for BullMQ
export interface TranscriptJobData {
  ticketId: string;
  guildId: string;
  format: 'html' | 'pdf';
  channelId: string;
  requestedBy: string;
}

export interface LevelCardJobData {
  userId: string;
  guildId: string;
  level: number;
  xp: number;
  rank: number;
  username: string;
  avatarUrl?: string;
}

export interface ModerationJobData {
  guildId: string;
  caseId: number;
  type: ModerationType;
  userId: string;
  moderatorId: string;
  reason?: string;
  duration?: number;
  notify: boolean;
}

// Webhook types
export interface WebhookEvent {
  type: string;
  data: Record<string, unknown>;
  timestamp: Date;
  source: string;
}

// Error types
export class LumiError extends Error {
  constructor(
    public code: string,
    message: string,
    public statusCode: number = 500,
    public details?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'LumiError';
  }
}

export class ValidationError extends LumiError {
  constructor(message: string, details?: Record<string, unknown>) {
    super('VALIDATION_ERROR', message, 400, details);
    this.name = 'ValidationError';
  }
}

export class PermissionError extends LumiError {
  constructor(message: string = 'Insufficient permissions') {
    super('PERMISSION_ERROR', message, 403);
    this.name = 'PermissionError';
  }
}

export class NotFoundError extends LumiError {
  constructor(resource: string = 'Resource') {
    super('NOT_FOUND', `${resource} not found`, 404);
    this.name = 'NotFoundError';
  }
}

export class RateLimitError extends LumiError {
  constructor(retryAfter: number) {
    super('RATE_LIMIT', 'Rate limit exceeded', 429, { retryAfter });
    this.name = 'RateLimitError';
  }
}

// Feature flag types
export interface FeatureFlags {
  enablePremiumFeatures: boolean;
  enableMetrics: boolean;
  enableSharding: boolean;
  enableAutomod: boolean;
  enableLeveling: boolean;
  enableInviteTracking: boolean;
  maxTicketsPerGuild: number;
  maxMembersPerGuild: number;
}
