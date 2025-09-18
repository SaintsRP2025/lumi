/**
 * Command type definitions
 */

import type { 
  SlashCommandBuilder, 
  CommandInteraction, 
  AutocompleteInteraction,
  PermissionFlagsBits,
} from 'discord.js';
import type { BotClient } from '../client/BotClient.js';
import type { GuildSettings, Entitlement } from '@lumi/config';

/**
 * Command execution context
 */
export interface CommandContext {
  client: BotClient;
  interaction: CommandInteraction;
  settings: GuildSettings;
  entitlement?: Entitlement | null;
}

/**
 * Slash command interface
 */
export interface SlashCommand {
  data: SlashCommandBuilder;
  
  // Permissions and restrictions
  permissions?: (keyof typeof PermissionFlagsBits)[];
  botPermissions?: (keyof typeof PermissionFlagsBits)[];
  ownerOnly?: boolean;
  guildOnly?: boolean;
  premiumOnly?: boolean;
  
  // Rate limiting
  cooldown?: number; // seconds
  globalCooldown?: number; // seconds
  
  // Feature requirements
  requiredFeatures?: string[];
  
  // Command execution
  execute(context: CommandContext): Promise<void>;
  
  // Autocomplete handler (optional)
  autocomplete?(interaction: AutocompleteInteraction): Promise<void>;
}

/**
 * Command category
 */
export enum CommandCategory {
  GENERAL = 'general',
  TICKETS = 'tickets',
  MODERATION = 'moderation',
  ADMIN = 'admin',
  PREMIUM = 'premium',
  UTILITY = 'utility',
}

/**
 * Command options validation
 */
export interface CommandValidation {
  validatePermissions?: boolean;
  validateGuild?: boolean;
  validatePremium?: boolean;
  validateFeatures?: boolean;
}

/**
 * Command error types
 */
export enum CommandError {
  MISSING_PERMISSIONS = 'MISSING_PERMISSIONS',
  MISSING_BOT_PERMISSIONS = 'MISSING_BOT_PERMISSIONS',
  GUILD_ONLY = 'GUILD_ONLY',
  OWNER_ONLY = 'OWNER_ONLY',
  PREMIUM_ONLY = 'PREMIUM_ONLY',
  FEATURE_DISABLED = 'FEATURE_DISABLED',
  COOLDOWN = 'COOLDOWN',
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  EXECUTION_ERROR = 'EXECUTION_ERROR',
}

/**
 * Command execution result
 */
export interface CommandResult {
  success: boolean;
  error?: CommandError;
  message?: string;
  data?: unknown;
}
