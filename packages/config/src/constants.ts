/**
 * Application constants and configuration values
 */

// Discord API Limits
export const DISCORD_LIMITS = {
  MESSAGE_CONTENT: 2000,
  EMBED_TITLE: 256,
  EMBED_DESCRIPTION: 4096,
  EMBED_FIELD_NAME: 256,
  EMBED_FIELD_VALUE: 1024,
  EMBED_FOOTER: 2048,
  EMBED_AUTHOR: 256,
  EMBED_FIELDS_MAX: 25,
  EMBED_TOTAL: 6000,
  COMPONENTS_PER_ROW: 5,
  ACTION_ROWS_MAX: 5,
} as const;

// Bot Configuration
export const BOT_CONFIG = {
  // Default colors
  COLORS: {
    PRIMARY: '#5865F2',
    SUCCESS: '#57F287',
    WARNING: '#FEE75C',
    ERROR: '#ED4245',
    INFO: '#3498DB',
    PREMIUM: '#FF73FA',
  },
  
  // Command cooldowns (in seconds)
  COOLDOWNS: {
    DEFAULT: 3,
    TICKET: 5,
    MODERATION: 10,
    ADMIN: 30,
  },
  
  // Pagination
  PAGINATION: {
    DEFAULT_PAGE_SIZE: 10,
    MAX_PAGE_SIZE: 25,
  },
  
  // Timeouts (in milliseconds)
  TIMEOUTS: {
    INTERACTION_REPLY: 15000,
    MODAL_SUBMIT: 600000, // 10 minutes
    BUTTON_INTERACTION: 300000, // 5 minutes
  },
} as const;

// Ticket System Configuration
export const TICKET_CONFIG = {
  // Status colors
  STATUS_COLORS: {
    OPEN: '#57F287',
    CLAIMED: '#FEE75C',
    PENDING_CLOSE: '#FF9500',
    CLOSED: '#ED4245',
    ARCHIVED: '#747F8D',
  },
  
  // Priority colors
  PRIORITY_COLORS: {
    LOW: '#57F287',
    NORMAL: '#5865F2',
    HIGH: '#FEE75C',
    URGENT: '#ED4245',
  },
  
  // Default messages
  MESSAGES: {
    WELCOME: 'Thank you for creating a ticket! Our team will be with you shortly.',
    OUT_OF_HOURS: 'Thank you for your message. This ticket has been created outside of our working hours. We will respond as soon as possible during our regular business hours.',
    CLOSE_CONFIRMATION: '{closer} is attempting to close this ticket. {creator}, please confirm that this ticket can be closed by reacting with ✅.',
    FEEDBACK: 'Thank you for using our ticket system! We would appreciate your feedback on your experience.',
  },
  
  // Limits
  LIMITS: {
    MAX_CATEGORIES: 25,
    MAX_TICKETS_PER_USER: 5,
    MAX_ATTACHMENT_SIZE: 10485760, // 10MB
    TRANSCRIPT_HISTORY_DAYS: 90,
  },
} as const;

// Moderation Configuration
export const MODERATION_CONFIG = {
  // Case type colors
  CASE_COLORS: {
    WARN: '#FEE75C',
    MUTE: '#FF9500',
    TIMEOUT: '#FF9500',
    KICK: '#FF6B6B',
    BAN: '#ED4245',
    SOFTBAN: '#FF9500',
    UNBAN: '#57F287',
    NOTE: '#5865F2',
  },
  
  // Default durations (in milliseconds)
  DEFAULT_DURATIONS: {
    MUTE: 3600000, // 1 hour
    TIMEOUT: 600000, // 10 minutes
  },
  
  // AutoMod settings
  AUTOMOD: {
    MAX_WARNS_BEFORE_ACTION: 3,
    SPAM_THRESHOLD: 5, // messages in 5 seconds
    MENTION_THRESHOLD: 5, // mentions in one message
    CAPS_THRESHOLD: 70, // percentage
    EMOJI_THRESHOLD: 5, // emojis in one message
  },
} as const;

// Premium Plan Configuration
export const PREMIUM_CONFIG = {
  PLANS: {
    FREE: {
      name: 'Free',
      price: 0,
      limits: {
        ticketsPerMonth: 100,
        categoriesMax: 5,
        autoModRules: 3,
        transcriptRetention: 30, // days
      },
      features: {
        basicTickets: true,
        basicModeration: true,
        webDashboard: true,
        discordSupport: false,
        customBranding: false,
        advancedAutoMod: false,
        prioritySupport: false,
      },
    },
    PRO: {
      name: 'Pro',
      price: 9.99,
      limits: {
        ticketsPerMonth: 500,
        categoriesMax: 15,
        autoModRules: 10,
        transcriptRetention: 90, // days
      },
      features: {
        basicTickets: true,
        basicModeration: true,
        webDashboard: true,
        discordSupport: true,
        customBranding: true,
        advancedAutoMod: true,
        prioritySupport: false,
      },
    },
    ENTERPRISE: {
      name: 'Enterprise',
      price: 29.99,
      limits: {
        ticketsPerMonth: -1, // unlimited
        categoriesMax: -1, // unlimited
        autoModRules: -1, // unlimited
        transcriptRetention: 365, // days
      },
      features: {
        basicTickets: true,
        basicModeration: true,
        webDashboard: true,
        discordSupport: true,
        customBranding: true,
        advancedAutoMod: true,
        prioritySupport: true,
      },
    },
  },
} as const;

// Rate Limiting Configuration
export const RATE_LIMIT_CONFIG = {
  // Per-user limits
  USER_LIMITS: {
    COMMANDS_PER_MINUTE: 20,
    TICKETS_PER_HOUR: 3,
    FEEDBACK_PER_DAY: 5,
  },
  
  // Per-guild limits
  GUILD_LIMITS: {
    TICKETS_PER_MINUTE: 10,
    MODERATION_ACTIONS_PER_MINUTE: 30,
  },
  
  // Global limits
  GLOBAL_LIMITS: {
    API_REQUESTS_PER_MINUTE: 1000,
  },
} as const;

// Job Queue Configuration
export const QUEUE_CONFIG = {
  NAMES: {
    TICKETS: 'tickets',
    MODERATION: 'moderation',
    TRANSCRIPTS: 'transcripts',
    NOTIFICATIONS: 'notifications',
    ANALYTICS: 'analytics',
  },
  
  PRIORITIES: {
    LOW: 1,
    NORMAL: 5,
    HIGH: 10,
    CRITICAL: 15,
  },
  
  DELAYS: {
    RETRY_BASE: 1000, // 1 second
    RETRY_MAX: 30000, // 30 seconds
  },
} as const;

// Logging Configuration
export const LOG_CONFIG = {
  LEVELS: {
    ERROR: 0,
    WARN: 1,
    INFO: 2,
    DEBUG: 3,
  },
  
  CATEGORIES: {
    BOT: 'bot',
    WEB: 'web',
    WORKER: 'worker',
    DATABASE: 'database',
    DISCORD: 'discord',
    AUDIT: 'audit',
  },
} as const;

// Security Configuration
export const SECURITY_CONFIG = {
  // Password requirements
  PASSWORD: {
    MIN_LENGTH: 8,
    REQUIRE_UPPERCASE: true,
    REQUIRE_LOWERCASE: true,
    REQUIRE_NUMBERS: true,
    REQUIRE_SYMBOLS: false,
  },
  
  // Session configuration
  SESSION: {
    MAX_AGE: 86400000, // 24 hours
    RENEWAL_THRESHOLD: 3600000, // 1 hour
  },
  
  // API key configuration
  API_KEY: {
    LENGTH: 32,
    PREFIX: 'lumi_',
  },
} as const;

// File Upload Configuration
export const UPLOAD_CONFIG = {
  MAX_FILE_SIZE: 10485760, // 10MB
  ALLOWED_EXTENSIONS: ['.png', '.jpg', '.jpeg', '.gif', '.webp', '.pdf', '.txt', '.log'],
  ALLOWED_MIME_TYPES: [
    'image/png',
    'image/jpeg',
    'image/gif',
    'image/webp',
    'application/pdf',
    'text/plain',
  ],
} as const;

// Time constants
export const TIME = {
  SECOND: 1000,
  MINUTE: 60 * 1000,
  HOUR: 60 * 60 * 1000,
  DAY: 24 * 60 * 60 * 1000,
  WEEK: 7 * 24 * 60 * 60 * 1000,
  MONTH: 30 * 24 * 60 * 60 * 1000,
  YEAR: 365 * 24 * 60 * 60 * 1000,
} as const;

// Error codes
export const ERROR_CODES = {
  // Authentication
  INVALID_TOKEN: 'INVALID_TOKEN',
  TOKEN_EXPIRED: 'TOKEN_EXPIRED',
  INSUFFICIENT_PERMISSIONS: 'INSUFFICIENT_PERMISSIONS',
  
  // Validation
  INVALID_INPUT: 'INVALID_INPUT',
  MISSING_REQUIRED_FIELD: 'MISSING_REQUIRED_FIELD',
  INVALID_FORMAT: 'INVALID_FORMAT',
  
  // Resources
  RESOURCE_NOT_FOUND: 'RESOURCE_NOT_FOUND',
  RESOURCE_ALREADY_EXISTS: 'RESOURCE_ALREADY_EXISTS',
  RESOURCE_LIMIT_EXCEEDED: 'RESOURCE_LIMIT_EXCEEDED',
  
  // Operations
  OPERATION_FAILED: 'OPERATION_FAILED',
  EXTERNAL_SERVICE_ERROR: 'EXTERNAL_SERVICE_ERROR',
  RATE_LIMIT_EXCEEDED: 'RATE_LIMIT_EXCEEDED',
  
  // Premium
  PREMIUM_REQUIRED: 'PREMIUM_REQUIRED',
  FEATURE_DISABLED: 'FEATURE_DISABLED',
} as const;
