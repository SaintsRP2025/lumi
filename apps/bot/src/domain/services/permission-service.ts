import type { GuildMember, PermissionResolvable } from 'discord.js';
import { PermissionFlagsBits } from 'discord.js';
import type { GuildSettings } from '@lumi/shared';
import { PERMISSION_LEVELS } from '@lumi/shared';

export class PermissionService {
  /**
   * Get user's permission level in a guild
   */
  static getPermissionLevel(member: GuildMember, settings: GuildSettings): number {
    // Owner has highest permissions
    if (member.guild.ownerId === member.id) {
      return PERMISSION_LEVELS.OWNER;
    }

    // Check admin permissions
    if (member.permissions.has(PermissionFlagsBits.Administrator) ||
        settings.adminRoleIds.some(roleId => member.roles.cache.has(roleId))) {
      return PERMISSION_LEVELS.ADMIN;
    }

    // Check moderator permissions
    if (member.permissions.has(PermissionFlagsBits.ModerateMembers) ||
        settings.moderatorRoleIds.some(roleId => member.roles.cache.has(roleId))) {
      return PERMISSION_LEVELS.MODERATOR;
    }

    // Check support permissions
    if (settings.supportRoleIds.some(roleId => member.roles.cache.has(roleId))) {
      return PERMISSION_LEVELS.SUPPORT;
    }

    return PERMISSION_LEVELS.USER;
  }

  /**
   * Check if user has specific permission level
   */
  static hasPermissionLevel(member: GuildMember, settings: GuildSettings, requiredLevel: number): boolean {
    const userLevel = this.getPermissionLevel(member, settings);
    return userLevel >= requiredLevel;
  }

  /**
   * Check if user has Discord permission
   */
  static hasDiscordPermission(member: GuildMember, permission: PermissionResolvable): boolean {
    return member.permissions.has(permission);
  }

  /**
   * Check if user can manage tickets
   */
  static canManageTickets(member: GuildMember, settings: GuildSettings): boolean {
    return this.hasPermissionLevel(member, settings, PERMISSION_LEVELS.SUPPORT);
  }

  /**
   * Check if user can use moderation commands
   */
  static canModerate(member: GuildMember, settings: GuildSettings): boolean {
    return this.hasPermissionLevel(member, settings, PERMISSION_LEVELS.MODERATOR);
  }

  /**
   * Check if user can manage guild settings
   */
  static canManageGuild(member: GuildMember, settings: GuildSettings): boolean {
    return this.hasPermissionLevel(member, settings, PERMISSION_LEVELS.ADMIN);
  }

  /**
   * Check if user can target another member for moderation
   */
  static canTargetMember(moderator: GuildMember, target: GuildMember, settings: GuildSettings): boolean {
    // Cannot target guild owner
    if (target.guild.ownerId === target.id) {
      return false;
    }

    // Cannot target self
    if (moderator.id === target.id) {
      return false;
    }

    // Cannot target bots (except with admin+ permissions)
    if (target.user.bot && !this.hasPermissionLevel(moderator, settings, PERMISSION_LEVELS.ADMIN)) {
      return false;
    }

    // Check role hierarchy
    const moderatorHighestRole = moderator.roles.highest;
    const targetHighestRole = target.roles.highest;

    if (moderatorHighestRole.position <= targetHighestRole.position) {
      return false;
    }

    // Check permission levels
    const moderatorLevel = this.getPermissionLevel(moderator, settings);
    const targetLevel = this.getPermissionLevel(target, settings);

    return moderatorLevel > targetLevel;
  }

  /**
   * Get permission context for a member
   */
  static getPermissionContext(member: GuildMember, settings: GuildSettings) {
    const level = this.getPermissionLevel(member, settings);
    
    return {
      level,
      isOwner: level === PERMISSION_LEVELS.OWNER,
      isAdmin: level >= PERMISSION_LEVELS.ADMIN,
      isModerator: level >= PERMISSION_LEVELS.MODERATOR,
      isSupport: level >= PERMISSION_LEVELS.SUPPORT,
      canManageTickets: this.canManageTickets(member, settings),
      canModerate: this.canModerate(member, settings),
      canManageGuild: this.canManageGuild(member, settings),
    };
  }

  /**
   * Format permission level as string
   */
  static formatPermissionLevel(level: number): string {
    switch (level) {
      case PERMISSION_LEVELS.OWNER:
        return 'Owner';
      case PERMISSION_LEVELS.ADMIN:
        return 'Administrator';
      case PERMISSION_LEVELS.MODERATOR:
        return 'Moderator';
      case PERMISSION_LEVELS.SUPPORT:
        return 'Support';
      default:
        return 'User';
    }
  }
}
