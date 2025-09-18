/**
 * @lumi/config - Configuration and database for Lumi bot
 * 
 * This package provides:
 * - Environment variable validation with Zod
 * - Prisma client for database access
 * - Application constants and configuration
 */

// Environment configuration
export * from './env.js';

// Database client
export * from './prisma.js';

// Constants
export * from './constants.js';

// Re-export Prisma types for convenience
export type {
  Guild,
  GuildSettings,
  Member,
  Ticket,
  TicketCategory,
  TicketMessage,
  TicketStatus,
  TicketPriority,
  Case,
  CaseType,
  AutoModRule,
  AutoModTriggerType,
  AutoModActionType,
  Entitlement,
  PremiumPlan,
  EntitlementStatus,
  AuditLog,
  Job,
  JobStatus,
  ApiKey,
  UserSession,
  PrismaClient,
} from '@prisma/client';
