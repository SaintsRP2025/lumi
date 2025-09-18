/**
 * Enhanced Discord client wrapper with additional functionality
 */

import { Client, Collection, Guild, GuildMember } from 'discord.js';
import type { Redis } from 'ioredis';
import { 
  prisma, 
  type GuildSettings, 
  type Member as PrismaMember,
  type Guild as PrismaGuild,
  type Entitlement,
} from '@lumi/config';
import { logger } from '@lumi/shared';
import type { SlashCommand } from '../types/Command.js';

/**
 * Enhanced bot client with caching and utilities
 */
export class BotClient {
  public readonly client: Client;
  public readonly redis: Redis;
  public readonly commands: Collection<string, SlashCommand> = new Collection();
  
  // Cache collections
  private guildSettingsCache = new Map<string, GuildSettings>();
  private memberCache = new Map<string, PrismaMember>();
  private entitlementCache = new Map<string, Entitlement>();

  constructor(client: Client, redis: Redis) {
    this.client = client;
    this.redis = redis;
  }

  /**
   * Get guild settings with caching
   */
  async getGuildSettings(guildId: string): Promise<GuildSettings | null> {
    // Check cache first
    if (this.guildSettingsCache.has(guildId)) {
      return this.guildSettingsCache.get(guildId)!;
    }

    try {
      // Try Redis cache
      const cached = await this.redis.get(`guild_settings:${guildId}`);
      if (cached) {
        const settings = JSON.parse(cached) as GuildSettings;
        this.guildSettingsCache.set(guildId, settings);
        return settings;
      }

      // Fetch from database
      const settings = await prisma.guildSettings.findUnique({
        where: { guildId },
        include: {
          ticketCategories: true,
          autoModRules: true,
        },
      });

      if (settings) {
        // Cache in both memory and Redis
        this.guildSettingsCache.set(guildId, settings);
        await this.redis.setex(`guild_settings:${guildId}`, 3600, JSON.stringify(settings));
      }

      return settings;
    } catch (error) {
      logger.error('Failed to get guild settings', error as Error, { guildId });
      return null;
    }
  }

  /**
   * Update guild settings and invalidate cache
   */
  async updateGuildSettings(
    guildId: string, 
    data: Partial<GuildSettings>
  ): Promise<GuildSettings | null> {
    try {
      const settings = await prisma.guildSettings.update({
        where: { guildId },
        data,
        include: {
          ticketCategories: true,
          autoModRules: true,
        },
      });

      // Update caches
      this.guildSettingsCache.set(guildId, settings);
      await this.redis.setex(`guild_settings:${guildId}`, 3600, JSON.stringify(settings));

      return settings;
    } catch (error) {
      logger.error('Failed to update guild settings', error as Error, { guildId, data });
      return null;
    }
  }

  /**
   * Get or create member record
   */
  async getOrCreateMember(guildId: string, userId: string): Promise<PrismaMember | null> {
    const cacheKey = `${guildId}:${userId}`;
    
    // Check cache first
    if (this.memberCache.has(cacheKey)) {
      return this.memberCache.get(cacheKey)!;
    }

    try {
      // Get Discord member for additional data
      const guild = this.client.guilds.cache.get(guildId);
      const discordMember = guild?.members.cache.get(userId);

      // Get or create member in database
      const member = await prisma.member.upsert({
        where: {
          userId_guildId: {
            userId,
            guildId,
          },
        },
        update: {
          username: discordMember?.user.username,
          displayName: discordMember?.user.displayName,
          nickname: discordMember?.nickname,
          avatarUrl: discordMember?.user.displayAvatarURL(),
          joinedAt: discordMember?.joinedAt,
        },
        create: {
          userId,
          guildId,
          username: discordMember?.user.username || 'Unknown',
          displayName: discordMember?.user.displayName,
          nickname: discordMember?.nickname,
          avatarUrl: discordMember?.user.displayAvatarURL(),
          joinedAt: discordMember?.joinedAt || new Date(),
        },
      });

      // Cache the result
      this.memberCache.set(cacheKey, member);

      return member;
    } catch (error) {
      logger.error('Failed to get or create member', error as Error, { guildId, userId });
      return null;
    }
  }

  /**
   * Get guild premium entitlement
   */
  async getGuildEntitlement(guildId: string): Promise<Entitlement | null> {
    // Check cache first
    if (this.entitlementCache.has(guildId)) {
      return this.entitlementCache.get(guildId)!;
    }

    try {
      const entitlement = await prisma.entitlement.findUnique({
        where: { guildId },
      });

      if (entitlement) {
        this.entitlementCache.set(guildId, entitlement);
      }

      return entitlement;
    } catch (error) {
      logger.error('Failed to get guild entitlement', error as Error, { guildId });
      return null;
    }
  }

  /**
   * Check if guild has feature access
   */
  async hasFeatureAccess(guildId: string, feature: string): Promise<boolean> {
    const entitlement = await this.getGuildEntitlement(guildId);
    
    if (!entitlement || entitlement.status !== 'ACTIVE') {
      // Free tier limitations
      return ['basicTickets', 'basicModeration', 'webDashboard'].includes(feature);
    }

    const features = entitlement.features as Record<string, boolean>;
    return features[feature] === true;
  }

  /**
   * Increment ticket counter for guild
   */
  async getNextTicketNumber(guildId: string): Promise<number> {
    try {
      const settings = await prisma.guildSettings.update({
        where: { guildId },
        data: {
          ticketCounterNext: {
            increment: 1,
          },
        },
        select: {
          ticketCounterNext: true,
        },
      });

      return settings.ticketCounterNext - 1; // Return the number before increment
    } catch (error) {
      logger.error('Failed to get next ticket number', error as Error, { guildId });
      return 1;
    }
  }

  /**
   * Log audit event
   */
  async logAuditEvent(
    guildId: string,
    action: string,
    actorId?: string,
    targetId?: string,
    details?: Record<string, unknown>,
    metadata?: Record<string, unknown>
  ): Promise<void> {
    try {
      await prisma.auditLog.create({
        data: {
          guildId,
          action,
          actorId,
          targetId,
          details,
          metadata,
        },
      });
    } catch (error) {
      logger.error('Failed to log audit event', error as Error, {
        guildId,
        action,
        actorId,
        targetId,
      });
    }
  }

  /**
   * Clear guild cache
   */
  clearGuildCache(guildId: string): void {
    this.guildSettingsCache.delete(guildId);
    this.entitlementCache.delete(guildId);
    
    // Clear member cache for this guild
    for (const [key] of this.memberCache) {
      if (key.startsWith(`${guildId}:`)) {
        this.memberCache.delete(key);
      }
    }

    // Clear Redis cache
    this.redis.del(`guild_settings:${guildId}`).catch(error => {
      logger.error('Failed to clear Redis cache', error as Error, { guildId });
    });
  }

  /**
   * Get guild information with settings
   */
  async getGuildWithSettings(guildId: string): Promise<{
    guild: Guild | null;
    settings: GuildSettings | null;
    entitlement: Entitlement | null;
  }> {
    const guild = this.client.guilds.cache.get(guildId) || null;
    const settings = await this.getGuildSettings(guildId);
    const entitlement = await this.getGuildEntitlement(guildId);

    return { guild, settings, entitlement };
  }

  /**
   * Check if user has permission in guild
   */
  hasPermission(
    member: GuildMember,
    settings: GuildSettings,
    permission: 'admin' | 'moderator' | 'support'
  ): boolean {
    // Guild owner always has all permissions
    if (member.guild.ownerId === member.user.id) {
      return true;
    }

    // Check role-based permissions
    switch (permission) {
      case 'admin':
        return (
          member.permissions.has('Administrator') ||
          settings.adminRoleIds.some(roleId => member.roles.cache.has(roleId))
        );
      
      case 'moderator':
        return (
          member.permissions.has('ModerateMembers') ||
          settings.moderatorRoleIds.some(roleId => member.roles.cache.has(roleId)) ||
          this.hasPermission(member, settings, 'admin')
        );
      
      case 'support':
        return (
          settings.supportRoleIds.some(roleId => member.roles.cache.has(roleId)) ||
          this.hasPermission(member, settings, 'moderator')
        );
      
      default:
        return false;
    }
  }

  /**
   * Get bot statistics
   */
  getStats(): {
    guilds: number;
    users: number;
    commands: number;
    uptime: number;
    memoryUsage: NodeJS.MemoryUsage;
  } {
    return {
      guilds: this.client.guilds.cache.size,
      users: this.client.users.cache.size,
      commands: this.commands.size,
      uptime: this.client.uptime || 0,
      memoryUsage: process.memoryUsage(),
    };
  }

  /**
   * Cleanup resources
   */
  async cleanup(): Promise<void> {
    this.guildSettingsCache.clear();
    this.memberCache.clear();
    this.entitlementCache.clear();
    
    try {
      await this.redis.quit();
    } catch (error) {
      logger.error('Failed to close Redis connection', error as Error);
    }
  }
}
