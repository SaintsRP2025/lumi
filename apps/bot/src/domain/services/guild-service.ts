import { prisma } from '@lumi/shared';
import type { Guild, GuildSettings, PremiumTier } from '@lumi/shared';
import { createLogger } from '../../infra/logger';
import { CacheManager } from '../../infra/cache-manager';

const logger = createLogger('guild-service');

export class GuildService {
  constructor(private cacheManager: CacheManager) {}

  /**
   * Get or create guild
   */
  async getOrCreateGuild(guildId: string, guildData?: { name: string; iconUrl?: string; ownerId: string }): Promise<Guild> {
    try {
      let guild = await prisma.guild.findUnique({
        where: { id: guildId },
        include: { settings: true },
      });

      if (!guild && guildData) {
        guild = await prisma.guild.create({
          data: {
            id: guildId,
            name: guildData.name,
            iconUrl: guildData.iconUrl,
            ownerId: guildData.ownerId,
            settings: {
              create: {
                // Default settings will be applied by Prisma defaults
              },
            },
          },
          include: { settings: true },
        });

        logger.info({ guildId, name: guildData.name }, 'Created new guild');
      }

      if (!guild) {
        throw new Error(`Guild ${guildId} not found and no creation data provided`);
      }

      return guild;
    } catch (error) {
      logger.error({ error, guildId }, 'Failed to get or create guild');
      throw error;
    }
  }

  /**
   * Get guild settings with caching
   */
  async getGuildSettings(guildId: string): Promise<GuildSettings | null> {
    try {
      // Try cache first
      const cached = await this.cacheManager.getGuildSettings(guildId);
      if (cached) {
        return cached;
      }

      // Fetch from database
      const settings = await prisma.guildSettings.findUnique({
        where: { guildId },
      });

      if (settings) {
        // Cache the result
        await this.cacheManager.setGuildSettings(guildId, settings);
      }

      return settings;
    } catch (error) {
      logger.error({ error, guildId }, 'Failed to get guild settings');
      throw error;
    }
  }

  /**
   * Update guild settings
   */
  async updateGuildSettings(guildId: string, data: Partial<GuildSettings>): Promise<GuildSettings> {
    try {
      const settings = await prisma.guildSettings.update({
        where: { guildId },
        data,
      });

      // Update cache
      await this.cacheManager.setGuildSettings(guildId, settings);

      logger.info({ guildId, updatedFields: Object.keys(data) }, 'Updated guild settings');
      return settings;
    } catch (error) {
      logger.error({ error, guildId }, 'Failed to update guild settings');
      throw error;
    }
  }

  /**
   * Check if guild has premium
   */
  async checkPremium(guildId: string): Promise<{ premium: boolean; tier: PremiumTier; expiresAt?: Date }> {
    try {
      const guild = await prisma.guild.findUnique({
        where: { id: guildId },
        select: {
          premium: true,
          premiumTier: true,
          premiumExpiresAt: true,
        },
      });

      if (!guild) {
        return { premium: false, tier: 'FREE' as PremiumTier };
      }

      // Check if premium has expired
      const now = new Date();
      const isExpired = guild.premiumExpiresAt && guild.premiumExpiresAt < now;

      if (isExpired && guild.premium) {
        // Update guild to remove premium status
        await prisma.guild.update({
          where: { id: guildId },
          data: {
            premium: false,
            premiumTier: 'FREE',
            premiumExpiresAt: null,
          },
        });

        return { premium: false, tier: 'FREE' as PremiumTier };
      }

      return {
        premium: guild.premium,
        tier: guild.premiumTier,
        expiresAt: guild.premiumExpiresAt || undefined,
      };
    } catch (error) {
      logger.error({ error, guildId }, 'Failed to check premium status');
      throw error;
    }
  }

  /**
   * Set guild premium status
   */
  async setPremium(guildId: string, tier: PremiumTier, expiresAt?: Date): Promise<void> {
    try {
      await prisma.guild.update({
        where: { id: guildId },
        data: {
          premium: tier !== 'FREE',
          premiumTier: tier,
          premiumExpiresAt: expiresAt,
        },
      });

      // Clear cache to force refresh
      await this.cacheManager.clearGuildCache(guildId);

      logger.info({ guildId, tier, expiresAt }, 'Updated guild premium status');
    } catch (error) {
      logger.error({ error, guildId }, 'Failed to update premium status');
      throw error;
    }
  }

  /**
   * Delete guild and all related data
   */
  async deleteGuild(guildId: string): Promise<void> {
    try {
      await prisma.guild.delete({
        where: { id: guildId },
      });

      // Clear cache
      await this.cacheManager.clearGuildCache(guildId);

      logger.info({ guildId }, 'Deleted guild and all related data');
    } catch (error) {
      logger.error({ error, guildId }, 'Failed to delete guild');
      throw error;
    }
  }

  /**
   * Get guild statistics
   */
  async getGuildStats(guildId: string) {
    try {
      const [ticketCount, caseCount, memberCount] = await Promise.all([
        prisma.ticket.count({ where: { guildId } }),
        prisma.moderationCase.count({ where: { guildId } }),
        prisma.member.count({ where: { guildId } }),
      ]);

      return {
        tickets: ticketCount,
        moderationCases: caseCount,
        members: memberCount,
      };
    } catch (error) {
      logger.error({ error, guildId }, 'Failed to get guild stats');
      throw error;
    }
  }
}
