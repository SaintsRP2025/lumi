import { PremiumTier } from '@prisma/client';

// Discord limits and constants
export const DISCORD_LIMITS = {
  MESSAGE_LENGTH: 2000,
  EMBED_TITLE_LENGTH: 256,
  EMBED_DESCRIPTION_LENGTH: 4096,
  EMBED_FIELD_NAME_LENGTH: 256,
  EMBED_FIELD_VALUE_LENGTH: 1024,
  EMBED_FOOTER_LENGTH: 2048,
  EMBED_AUTHOR_LENGTH: 256,
  EMBED_TOTAL_LENGTH: 6000,
  EMBED_FIELDS_MAX: 25,
  COMPONENTS_PER_ROW: 5,
  COMPONENT_ROWS_MAX: 5,
  SELECT_MENU_OPTIONS_MAX: 25,
  BUTTON_LABEL_LENGTH: 80,
  MODAL_TITLE_LENGTH: 45,
  TEXT_INPUT_LABEL_LENGTH: 45,
  TEXT_INPUT_PLACEHOLDER_LENGTH: 100,
  TEXT_INPUT_MIN_LENGTH: 0,
  TEXT_INPUT_MAX_LENGTH: 4000,
  SLASH_COMMAND_NAME_LENGTH: 32,
  SLASH_COMMAND_DESCRIPTION_LENGTH: 100,
  SLASH_COMMAND_OPTION_NAME_LENGTH: 32,
  SLASH_COMMAND_OPTION_DESCRIPTION_LENGTH: 100,
  SLASH_COMMAND_OPTION_CHOICES_MAX: 25,
  ATTACHMENT_SIZE_MAX: 25 * 1024 * 1024, // 25MB
} as const;

// Bot configuration
export const BOT_CONFIG = {
  DEFAULT_PREFIX: '!',
  COMMAND_COOLDOWN_DEFAULT: 3000, // 3 seconds
  XP_COOLDOWN: 60000, // 1 minute
  XP_PER_MESSAGE: { min: 15, max: 25 },
  LEVEL_XP_BASE: 100,
  LEVEL_XP_MULTIPLIER: 1.2,
  MAX_WARNINGS_BEFORE_ACTION: 3,
  TEMP_MUTE_MAX_DURATION: 28 * 24 * 60 * 60, // 28 days in seconds
  TEMP_BAN_MAX_DURATION: 7 * 24 * 60 * 60, // 7 days in seconds
  PURGE_MAX_MESSAGES: 100,
  INVITE_CACHE_TTL: 300000, // 5 minutes
  MEMBER_CACHE_TTL: 600000, // 10 minutes
  SETTINGS_CACHE_TTL: 300000, // 5 minutes
} as const;

// Colors for embeds
export const COLORS = {
  PRIMARY: '#5865F2',
  SUCCESS: '#57F287',
  WARNING: '#FEE75C',
  ERROR: '#ED4245',
  INFO: '#5865F2',
  PREMIUM: '#FF73FA',
  TICKET: '#00D9FF',
  MODERATION: '#FF6B6B',
  LEVELING: '#4ECDC4',
  
  // Ticket status colors
  TICKET_OPEN: '#57F287',
  TICKET_CLAIMED: '#FEE75C',
  TICKET_PENDING_CLOSE: '#FF6B6B',
  TICKET_CLOSED: '#99AAB5',
  TICKET_ARCHIVED: '#36393F',
  
  // Premium tier colors
  FREE: '#99AAB5',
  PRO: '#FF73FA',
  ENTERPRISE: '#FF9500',
} as const;

// Premium tier configurations
export const PREMIUM_TIERS = {
  [PremiumTier.FREE]: {
    name: 'Free',
    maxTickets: 10,
    maxTicketCategories: 3,
    maxModerationLogs: 100,
    maxCustomCommands: 0,
    features: ['basic_tickets', 'basic_moderation'],
    color: COLORS.FREE,
  },
  [PremiumTier.PRO]: {
    name: 'Pro',
    maxTickets: 100,
    maxTicketCategories: 10,
    maxModerationLogs: 1000,
    maxCustomCommands: 20,
    features: [
      'basic_tickets',
      'basic_moderation', 
      'advanced_tickets',
      'transcript_pdf',
      'custom_embeds',
      'automod',
      'leveling_system',
      'invite_tracking',
      'reaction_roles',
    ],
    color: COLORS.PRO,
  },
  [PremiumTier.ENTERPRISE]: {
    name: 'Enterprise',
    maxTickets: null, // unlimited
    maxTicketCategories: null,
    maxModerationLogs: null,
    maxCustomCommands: null,
    features: [
      'basic_tickets',
      'basic_moderation',
      'advanced_tickets',
      'transcript_pdf',
      'custom_embeds',
      'automod',
      'leveling_system',
      'invite_tracking',
      'reaction_roles',
      'custom_commands',
      'advanced_analytics',
      'priority_support',
      'white_label',
    ],
    color: COLORS.ENTERPRISE,
  },
} as const;

// Permission levels
export const PERMISSION_LEVELS = {
  USER: 0,
  SUPPORT: 1,
  MODERATOR: 2,
  ADMIN: 3,
  OWNER: 4,
} as const;

// Audit log action types
export const AUDIT_ACTIONS = {
  // Guild actions
  GUILD_SETTINGS_UPDATE: 'guild.settings.update',
  GUILD_PREMIUM_UPGRADE: 'guild.premium.upgrade',
  GUILD_PREMIUM_DOWNGRADE: 'guild.premium.downgrade',
  
  // Ticket actions
  TICKET_CREATE: 'ticket.create',
  TICKET_CLAIM: 'ticket.claim',
  TICKET_UNCLAIM: 'ticket.unclaim',
  TICKET_CLOSE: 'ticket.close',
  TICKET_REOPEN: 'ticket.reopen',
  TICKET_DELETE: 'ticket.delete',
  TICKET_TRANSCRIPT: 'ticket.transcript',
  
  // Moderation actions
  MEMBER_WARN: 'member.warn',
  MEMBER_MUTE: 'member.mute',
  MEMBER_UNMUTE: 'member.unmute',
  MEMBER_KICK: 'member.kick',
  MEMBER_BAN: 'member.ban',
  MEMBER_UNBAN: 'member.unban',
  MEMBER_SOFTBAN: 'member.softban',
  MEMBER_NOTE: 'member.note',
  
  // Message actions
  MESSAGE_PURGE: 'message.purge',
  MESSAGE_AUTOMOD: 'message.automod',
  
  // Role actions
  ROLE_ADD: 'role.add',
  ROLE_REMOVE: 'role.remove',
  
  // Channel actions
  CHANNEL_CREATE: 'channel.create',
  CHANNEL_DELETE: 'channel.delete',
  CHANNEL_UPDATE: 'channel.update',
} as const;

// Job queue names
export const QUEUE_NAMES = {
  TICKETS: 'tickets',
  MODERATION: 'moderation',
  TRANSCRIPTS: 'transcripts',
  LEVELING: 'leveling',
  NOTIFICATIONS: 'notifications',
  CLEANUP: 'cleanup',
  METRICS: 'metrics',
} as const;

// Job priorities
export const JOB_PRIORITIES = {
  CRITICAL: 100,
  HIGH: 75,
  NORMAL: 50,
  LOW: 25,
  BACKGROUND: 1,
} as const;

// Rate limits
export const RATE_LIMITS = {
  COMMANDS_PER_MINUTE: 30,
  TICKETS_PER_HOUR: 5,
  MESSAGES_PER_MINUTE: 100,
  API_REQUESTS_PER_MINUTE: 60,
  TRANSCRIPTS_PER_HOUR: 10,
} as const;

// File upload constraints
export const FILE_UPLOAD = {
  MAX_SIZE: 10 * 1024 * 1024, // 10MB
  ALLOWED_TYPES: [
    'image/jpeg',
    'image/png',
    'image/gif',
    'image/webp',
    'text/plain',
    'application/pdf',
  ],
  MAX_FILES_PER_UPLOAD: 5,
} as const;

// Regex patterns
export const PATTERNS = {
  DISCORD_ID: /^\d{17,19}$/,
  DISCORD_INVITE: /discord(?:\.gg|app\.com\/invite|\.com\/invite)\/([a-zA-Z0-9-]+)/gi,
  URL: /https?:\/\/(www\.)?[-a-zA-Z0-9@:%._\+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b([-a-zA-Z0-9()@:%_\+.~#?&//=]*)/gi,
  EMAIL: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  HEX_COLOR: /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/,
  TIME: /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/,
  TICKET_ID: /^[a-z]+-\d+$/,
} as const;

// Default messages
export const DEFAULT_MESSAGES = {
  TICKET_WELCOME: 'Thank you for creating a ticket! Our team will be with you shortly.',
  TICKET_CLAIM: '{user} has claimed this ticket.',
  TICKET_UNCLAIM: '{user} has unclaimed this ticket.',
  TICKET_CLOSE_CONFIRM: '{closer} wants to close this ticket. {creator}, please confirm by clicking the button below.',
  TICKET_CLOSED: 'This ticket has been closed by {closer}.',
  TICKET_REOPENED: 'This ticket has been reopened by {opener}.',
  TICKET_AUTO_CLOSE: 'This ticket has been automatically closed due to inactivity.',
  
  FEEDBACK_REQUEST: 'Thank you for using our ticket system! We would appreciate your feedback.',
  FEEDBACK_THANKS: 'Thank you for your feedback!',
  
  OUT_OF_HOURS: 'Thank you for your message. This ticket was created outside of our working hours. We will respond as soon as possible during our regular business hours.',
  
  MODERATION_DM: 'You have been {action} in {guild} for: {reason}',
  MODERATION_LOG: '**{action}** | {target}\n**Moderator:** {moderator}\n**Reason:** {reason}',
  
  LEVEL_UP: 'Congratulations {user}! You have reached level {level}!',
  LEVEL_ROLE_ADDED: 'You have been given the {role} role for reaching level {level}!',
  
  AFK_SET: '{user} is now AFK: {message}',
  AFK_REMOVED: 'Welcome back {user}! I removed your AFK status.',
  
  WELCOME: 'Welcome to {guild}, {user}!',
  GOODBYE: '{user} has left the server.',
  
  ERROR_GENERIC: 'An error occurred while processing your request. Please try again later.',
  ERROR_PERMISSIONS: 'You do not have permission to use this command.',
  ERROR_COOLDOWN: 'You are on cooldown. Please wait {time} before using this command again.',
  ERROR_PREMIUM_REQUIRED: 'This feature requires a premium subscription.',
  ERROR_PREMIUM_LIMIT: 'You have reached the limit for your premium tier.',
} as const;

// Emoji constants
export const EMOJIS = {
  SUCCESS: '✅',
  ERROR: '❌',
  WARNING: '⚠️',
  INFO: 'ℹ️',
  LOADING: '⏳',
  TICKET: '🎫',
  LOCK: '🔒',
  UNLOCK: '🔓',
  CLAIM: '✋',
  CLOSE: '🔐',
  REOPEN: '🔓',
  TRANSCRIPT: '📄',
  FEEDBACK: '⭐',
  THUMBS_UP: '👍',
  THUMBS_DOWN: '👎',
  LEVEL_UP: '🎉',
  CROWN: '👑',
  SHIELD: '🛡️',
  HAMMER: '🔨',
  MUTE: '🔇',
  BAN: '🔨',
  KICK: '👢',
  WARN: '⚠️',
  NOTE: '📝',
  ONLINE: '🟢',
  IDLE: '🟡',
  DND: '🔴',
  OFFLINE: '⚫',
  PREMIUM: '⭐',
  FREE: '🆓',
  ARROW_UP: '⬆️',
  ARROW_DOWN: '⬇️',
  ARROW_LEFT: '⬅️',
  ARROW_RIGHT: '➡️',
  FIRST_PAGE: '⏪',
  LAST_PAGE: '⏩',
  PREVIOUS_PAGE: '◀️',
  NEXT_PAGE: '▶️',
  STOP: '⏹️',
  PLAY: '▶️',
  PAUSE: '⏸️',
} as const;

// API endpoints
export const API_ENDPOINTS = {
  DISCORD_API: 'https://discord.com/api/v10',
  CDN: 'https://cdn.discordapp.com',
} as const;
