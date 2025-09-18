/**
 * Discord-specific utility functions
 */

import {
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  StringSelectMenuBuilder,
  type APIEmbed,
  type Guild,
  type GuildMember,
  type User,
  type InteractionReplyOptions,
  type EmbedData,
  ButtonStyle,
} from 'discord.js';

import { BOT_CONFIG } from '@lumi/config';
import type { 
  EmbedOptions, 
  ComponentRow, 
  ButtonComponent, 
  SelectMenuComponent,
  SelectOption,
  ColorHex,
} from '../types/index.js';

/**
 * Create a Discord embed with consistent styling
 */
export function createEmbed(options: EmbedOptions): EmbedBuilder {
  const embed = new EmbedBuilder();

  if (options.title) embed.setTitle(options.title);
  if (options.description) embed.setDescription(options.description);
  if (options.color) embed.setColor(options.color);
  if (options.fields) embed.addFields(options.fields);
  if (options.footer) embed.setFooter(options.footer);
  if (options.author) embed.setAuthor(options.author);
  if (options.thumbnail) embed.setThumbnail(options.thumbnail);
  if (options.image) embed.setImage(options.image);
  if (options.timestamp) embed.setTimestamp(new Date(options.timestamp));

  return embed;
}

/**
 * Create a success embed
 */
export function createSuccessEmbed(
  title: string,
  description?: string,
  options?: Partial<EmbedOptions>
): EmbedBuilder {
  return createEmbed({
    title: `✅ ${title}`,
    description,
    color: BOT_CONFIG.COLORS.SUCCESS,
    ...options,
  });
}

/**
 * Create an error embed
 */
export function createErrorEmbed(
  title: string,
  description?: string,
  options?: Partial<EmbedOptions>
): EmbedBuilder {
  return createEmbed({
    title: `❌ ${title}`,
    description,
    color: BOT_CONFIG.COLORS.ERROR,
    ...options,
  });
}

/**
 * Create a warning embed
 */
export function createWarningEmbed(
  title: string,
  description?: string,
  options?: Partial<EmbedOptions>
): EmbedBuilder {
  return createEmbed({
    title: `⚠️ ${title}`,
    description,
    color: BOT_CONFIG.COLORS.WARNING,
    ...options,
  });
}

/**
 * Create an info embed
 */
export function createInfoEmbed(
  title: string,
  description?: string,
  options?: Partial<EmbedOptions>
): EmbedBuilder {
  return createEmbed({
    title: `ℹ️ ${title}`,
    description,
    color: BOT_CONFIG.COLORS.INFO,
    ...options,
  });
}

/**
 * Create a premium embed
 */
export function createPremiumEmbed(
  title: string,
  description?: string,
  options?: Partial<EmbedOptions>
): EmbedBuilder {
  return createEmbed({
    title: `💎 ${title}`,
    description,
    color: BOT_CONFIG.COLORS.PREMIUM,
    ...options,
  });
}

/**
 * Create an action row with buttons
 */
export function createButtonRow(...buttons: ButtonBuilder[]): ActionRowBuilder<ButtonBuilder> {
  return new ActionRowBuilder<ButtonBuilder>().addComponents(...buttons);
}

/**
 * Create an action row with a select menu
 */
export function createSelectMenuRow(menu: StringSelectMenuBuilder): ActionRowBuilder<StringSelectMenuBuilder> {
  return new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(menu);
}

/**
 * Create a button component
 */
export function createButton(options: {
  customId?: string;
  label?: string;
  style: ButtonStyle;
  emoji?: string;
  url?: string;
  disabled?: boolean;
}): ButtonBuilder {
  const button = new ButtonBuilder();

  if (options.customId) button.setCustomId(options.customId);
  if (options.label) button.setLabel(options.label);
  if (options.emoji) button.setEmoji(options.emoji);
  if (options.url) button.setURL(options.url);
  if (options.disabled) button.setDisabled(options.disabled);

  button.setStyle(options.style);

  return button;
}

/**
 * Create a select menu
 */
export function createSelectMenu(options: {
  customId: string;
  placeholder?: string;
  options: SelectOption[];
  minValues?: number;
  maxValues?: number;
  disabled?: boolean;
}): StringSelectMenuBuilder {
  const menu = new StringSelectMenuBuilder()
    .setCustomId(options.customId)
    .setOptions(options.options.map(opt => ({
      label: opt.label,
      value: opt.value,
      description: opt.description,
      emoji: opt.emoji,
      default: opt.default,
    })));

  if (options.placeholder) menu.setPlaceholder(options.placeholder);
  if (options.minValues) menu.setMinValues(options.minValues);
  if (options.maxValues) menu.setMaxValues(options.maxValues);
  if (options.disabled) menu.setDisabled(options.disabled);

  return menu;
}

/**
 * Get user display name (nickname or username)
 */
export function getDisplayName(member: GuildMember): string;
export function getDisplayName(user: User): string;
export function getDisplayName(userOrMember: User | GuildMember): string {
  if ('nickname' in userOrMember) {
    return userOrMember.nickname || userOrMember.user.username;
  }
  return userOrMember.username;
}

/**
 * Get user avatar URL with fallback
 */
export function getAvatarURL(member: GuildMember, size?: number): string;
export function getAvatarURL(user: User, size?: number): string;
export function getAvatarURL(userOrMember: User | GuildMember, size = 128): string {
  const user = 'user' in userOrMember ? userOrMember.user : userOrMember;
  
  if ('displayAvatarURL' in userOrMember) {
    return userOrMember.displayAvatarURL({ size, extension: 'png' });
  }
  
  return user.displayAvatarURL({ size, extension: 'png' });
}

/**
 * Format user mention
 */
export function formatUserMention(userId: string): string {
  return `<@${userId}>`;
}

/**
 * Format channel mention
 */
export function formatChannelMention(channelId: string): string {
  return `<#${channelId}>`;
}

/**
 * Format role mention
 */
export function formatRoleMention(roleId: string): string {
  return `<@&${roleId}>`;
}

/**
 * Format timestamp for Discord
 */
export function formatDiscordTimestamp(date: Date, style?: 't' | 'T' | 'd' | 'D' | 'f' | 'F' | 'R'): string {
  const timestamp = Math.floor(date.getTime() / 1000);
  return style ? `<t:${timestamp}:${style}>` : `<t:${timestamp}>`;
}

/**
 * Truncate text to fit Discord limits
 */
export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength - 3) + '...';
}

/**
 * Split text into chunks that fit Discord limits
 */
export function splitText(text: string, maxLength = 2000): string[] {
  if (text.length <= maxLength) return [text];

  const chunks: string[] = [];
  let currentChunk = '';

  const lines = text.split('\n');
  
  for (const line of lines) {
    if (currentChunk.length + line.length + 1 > maxLength) {
      if (currentChunk) {
        chunks.push(currentChunk);
        currentChunk = '';
      }
      
      // If a single line is too long, split it by words
      if (line.length > maxLength) {
        const words = line.split(' ');
        for (const word of words) {
          if (currentChunk.length + word.length + 1 > maxLength) {
            if (currentChunk) {
              chunks.push(currentChunk);
              currentChunk = '';
            }
          }
          currentChunk += (currentChunk ? ' ' : '') + word;
        }
      } else {
        currentChunk = line;
      }
    } else {
      currentChunk += (currentChunk ? '\n' : '') + line;
    }
  }

  if (currentChunk) {
    chunks.push(currentChunk);
  }

  return chunks;
}

/**
 * Check if user has permission in guild
 */
export function hasPermission(
  member: GuildMember,
  permission: keyof typeof import('discord.js').PermissionFlagsBits
): boolean {
  return member.permissions.has(permission);
}

/**
 * Check if user has any of the specified roles
 */
export function hasAnyRole(member: GuildMember, roleIds: string[]): boolean {
  return roleIds.some(roleId => member.roles.cache.has(roleId));
}

/**
 * Check if user is guild owner
 */
export function isGuildOwner(member: GuildMember): boolean {
  return member.guild.ownerId === member.user.id;
}

/**
 * Get guild icon URL with fallback
 */
export function getGuildIconURL(guild: Guild, size = 128): string | null {
  return guild.iconURL({ size, extension: 'png' });
}

/**
 * Parse Discord snowflake timestamp
 */
export function getSnowflakeTimestamp(snowflake: string): Date {
  const timestamp = (BigInt(snowflake) >> 22n) + 1420070400000n;
  return new Date(Number(timestamp));
}

/**
 * Validate Discord snowflake ID
 */
export function isValidSnowflake(id: string): boolean {
  return /^\d{17,19}$/.test(id);
}

/**
 * Create an ephemeral error response
 */
export function createErrorResponse(message: string): InteractionReplyOptions {
  return {
    embeds: [createErrorEmbed('Error', message)],
    ephemeral: true,
  };
}

/**
 * Create an ephemeral success response
 */
export function createSuccessResponse(message: string): InteractionReplyOptions {
  return {
    embeds: [createSuccessEmbed('Success', message)],
    ephemeral: true,
  };
}

/**
 * Escape Discord markdown
 */
export function escapeMarkdown(text: string): string {
  return text.replace(/([*_`~\\|])/g, '\\$1');
}

/**
 * Convert hex color to decimal
 */
export function hexToDecimal(hex: ColorHex): number {
  return parseInt(hex.slice(1), 16);
}

/**
 * Convert decimal color to hex
 */
export function decimalToHex(decimal: number): ColorHex {
  return `#${decimal.toString(16).padStart(6, '0')}` as ColorHex;
}
