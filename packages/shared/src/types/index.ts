/**
 * Shared types and interfaces used across the Lumi bot applications
 */

import type { 
  Guild as PrismaGuild,
  GuildSettings as PrismaGuildSettings,
  Member as PrismaMember,
  Ticket as PrismaTicket,
  TicketCategory as PrismaTicketCategory,
  Case as PrismaCase,
  Entitlement as PrismaEntitlement,
  PremiumPlan,
  TicketStatus,
  TicketPriority,
  CaseType,
  AutoModTriggerType,
  AutoModActionType,
} from '@lumi/config';

import type {
  APIEmbed,
  APIEmbedField,
  ButtonInteraction,
  CommandInteraction,
  Guild,
  GuildMember,
  Message,
  StringSelectMenuInteraction,
  ModalSubmitInteraction,
  User,
} from 'discord.js';

// ===== Base Types =====

/**
 * Generic API response wrapper
 */
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
  };
  meta?: {
    pagination?: {
      page: number;
      limit: number;
      total: number;
      pages: number;
    };
    timestamp: string;
  };
}

/**
 * Paginated response
 */
export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  meta: {
    pagination: {
      page: number;
      limit: number;
      total: number;
      pages: number;
    };
    timestamp: string;
  };
}

/**
 * Error details for consistent error handling
 */
export interface ErrorDetails {
  code: string;
  message: string;
  field?: string;
  value?: unknown;
  context?: Record<string, unknown>;
}

// ===== Discord Types =====

/**
 * Extended guild information with settings
 */
export interface GuildWithSettings extends PrismaGuild {
  settings?: PrismaGuildSettings | null;
}

/**
 * Discord interaction union type
 */
export type DiscordInteraction = 
  | CommandInteraction
  | ButtonInteraction
  | StringSelectMenuInteraction
  | ModalSubmitInteraction;

/**
 * Bot command context
 */
export interface CommandContext {
  interaction: CommandInteraction;
  guild: Guild;
  member: GuildMember;
  user: User;
  settings: PrismaGuildSettings;
  entitlement?: PrismaEntitlement | null;
}

/**
 * Bot event context
 */
export interface EventContext {
  guild?: Guild;
  member?: GuildMember;
  user?: User;
  settings?: PrismaGuildSettings;
}

// ===== Ticket System Types =====

/**
 * Ticket with full relations
 */
export interface TicketWithRelations extends PrismaTicket {
  guild: PrismaGuild;
  category: PrismaTicketCategory;
  creator: PrismaMember;
  claimer?: PrismaMember | null;
  closer?: PrismaMember | null;
  _count?: {
    messages: number;
  };
}

/**
 * Ticket creation request
 */
export interface CreateTicketRequest {
  guildId: string;
  categoryId: string;
  creatorId: string;
  subject?: string;
  customMessage?: string;
}

/**
 * Ticket update request
 */
export interface UpdateTicketRequest {
  status?: TicketStatus;
  priority?: TicketPriority;
  claimerId?: string | null;
  tags?: string[];
  subject?: string;
}

/**
 * Ticket feedback data
 */
export interface TicketFeedback {
  ticketId: string;
  rating: number; // 1-5
  comment?: string;
  categories?: string[];
}

/**
 * Ticket transcript data
 */
export interface TicketTranscript {
  ticketId: string;
  format: 'html' | 'pdf' | 'json';
  url?: string;
  fileName: string;
  size: number;
  generatedAt: Date;
}

// ===== Moderation Types =====

/**
 * Moderation case with full relations
 */
export interface CaseWithRelations extends PrismaCase {
  guild: PrismaGuild;
  target: PrismaMember;
  issuer: PrismaMember;
}

/**
 * Moderation action request
 */
export interface ModerationActionRequest {
  type: CaseType;
  targetId: string;
  issuerId: string;
  reason?: string;
  duration?: number; // in milliseconds
  evidence?: Record<string, unknown>;
}

/**
 * AutoMod trigger data
 */
export interface AutoModTrigger {
  type: AutoModTriggerType;
  message: Message;
  triggeredRules: string[];
  severity: 'low' | 'medium' | 'high';
  confidence: number; // 0-1
}

/**
 * AutoMod action result
 */
export interface AutoModActionResult {
  action: AutoModActionType;
  success: boolean;
  reason?: string;
  caseId?: string;
}

// ===== Premium System Types =====

/**
 * Premium features available to a plan
 */
export interface PremiumFeatures {
  basicTickets: boolean;
  basicModeration: boolean;
  webDashboard: boolean;
  discordSupport: boolean;
  customBranding: boolean;
  advancedAutoMod: boolean;
  prioritySupport: boolean;
}

/**
 * Premium limits for a plan
 */
export interface PremiumLimits {
  ticketsPerMonth: number; // -1 for unlimited
  categoriesMax: number;
  autoModRules: number;
  transcriptRetention: number; // days
}

/**
 * Premium plan information
 */
export interface PremiumPlanInfo {
  plan: PremiumPlan;
  name: string;
  price: number;
  features: PremiumFeatures;
  limits: PremiumLimits;
}

/**
 * Feature gate check result
 */
export interface FeatureGateResult {
  allowed: boolean;
  reason?: string;
  upgradeRequired?: boolean;
  currentPlan?: PremiumPlan;
  requiredPlan?: PremiumPlan;
}

// ===== Web Dashboard Types =====

/**
 * Dashboard user session
 */
export interface DashboardUser {
  id: string;
  username: string;
  discriminator: string;
  avatar?: string;
  guilds: DashboardGuild[];
}

/**
 * Guild information for dashboard
 */
export interface DashboardGuild {
  id: string;
  name: string;
  icon?: string;
  owner: boolean;
  permissions: string;
  botMember: boolean;
}

/**
 * Dashboard statistics
 */
export interface DashboardStats {
  tickets: {
    total: number;
    open: number;
    closed: number;
    thisMonth: number;
  };
  moderation: {
    totalCases: number;
    activeWarns: number;
    thisMonth: number;
  };
  activity: {
    commandsUsed: number;
    messagesProcessed: number;
    autoModTriggers: number;
  };
}

// ===== Job Queue Types =====

/**
 * Job data for different job types
 */
export interface JobData {
  transcriptGeneration: {
    ticketId: string;
    format: 'html' | 'pdf';
    userId: string;
  };
  ticketReminder: {
    ticketId: string;
    reminderType: 'inactivity' | 'feedback' | 'sla';
  };
  moderationAction: {
    caseId: string;
    action: 'execute' | 'expire' | 'appeal';
  };
  analyticsUpdate: {
    guildId: string;
    type: 'daily' | 'weekly' | 'monthly';
  };
}

/**
 * Job options for queue operations
 */
export interface JobOptions {
  priority?: number;
  delay?: number;
  attempts?: number;
  removeOnComplete?: number;
  removeOnFail?: number;
}

// ===== Utility Types =====

/**
 * Color hex string
 */
export type ColorHex = `#${string}`;

/**
 * Discord snowflake ID
 */
export type Snowflake = string;

/**
 * ISO 8601 timestamp string
 */
export type Timestamp = string;

/**
 * Embed builder helper
 */
export interface EmbedOptions {
  title?: string;
  description?: string;
  color?: ColorHex | number;
  fields?: APIEmbedField[];
  footer?: {
    text: string;
    iconURL?: string;
  };
  author?: {
    name: string;
    iconURL?: string;
    url?: string;
  };
  thumbnail?: string;
  image?: string;
  timestamp?: Date | string;
}

/**
 * Component row types
 */
export type ComponentRow = {
  type: 1; // ACTION_ROW
  components: ComponentTypes[];
};

/**
 * Component types union
 */
export type ComponentTypes = ButtonComponent | SelectMenuComponent;

/**
 * Button component
 */
export interface ButtonComponent {
  type: 2; // BUTTON
  style: 1 | 2 | 3 | 4 | 5; // PRIMARY, SECONDARY, SUCCESS, DANGER, LINK
  label?: string;
  emoji?: {
    name?: string;
    id?: string;
    animated?: boolean;
  };
  custom_id?: string;
  url?: string;
  disabled?: boolean;
}

/**
 * Select menu component
 */
export interface SelectMenuComponent {
  type: 3; // STRING_SELECT
  custom_id: string;
  options: SelectOption[];
  placeholder?: string;
  min_values?: number;
  max_values?: number;
  disabled?: boolean;
}

/**
 * Select menu option
 */
export interface SelectOption {
  label: string;
  value: string;
  description?: string;
  emoji?: {
    name?: string;
    id?: string;
    animated?: boolean;
  };
  default?: boolean;
}

// ===== Validation Types =====

/**
 * Input validation result
 */
export interface ValidationResult {
  success: boolean;
  errors: ValidationError[];
  data?: unknown;
}

/**
 * Validation error
 */
export interface ValidationError {
  field: string;
  message: string;
  code: string;
  value?: unknown;
}

// ===== Export all types =====
export type * from '@lumi/config';
