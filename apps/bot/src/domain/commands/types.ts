import type { SlashCommandBuilder, ChatInputCommandInteraction, PermissionResolvable } from 'discord.js';
import type { PremiumTier } from '@lumi/shared';

export interface Command {
  data: SlashCommandBuilder;
  execute: (interaction: ChatInputCommandInteraction, context: CommandContext) => Promise<void>;
  cooldown?: number; // in seconds
  permissions?: PermissionResolvable[];
  premiumTier?: PremiumTier;
  developerOnly?: boolean;
  category: CommandCategory;
}

export interface CommandContext {
  guildId: string;
  channelId: string;
  userId: string;
  settings: any; // Guild settings from database
  premium: boolean;
  premiumTier: PremiumTier;
  permissions: {
    isOwner: boolean;
    isAdmin: boolean;
    isModerator: boolean;
    isSupport: boolean;
  };
}

export enum CommandCategory {
  TICKETS = 'tickets',
  MODERATION = 'moderation',
  UTILITY = 'utility',
  LEVELING = 'leveling',
  PREMIUM = 'premium',
  ADMIN = 'admin',
  DEVELOPER = 'developer',
}

export interface CommandError extends Error {
  code: string;
  userMessage?: string;
  ephemeral?: boolean;
}
