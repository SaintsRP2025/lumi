/**
 * Guild create event handler - when bot joins a guild
 */

import { prisma, PREMIUM_CONFIG } from '@lumi/config';
import { logger } from '@lumi/shared';
import type { EventHandler } from '../types/Event.js';

/**
 * Handle guild create events (bot joins a guild)
 */
const guildCreateEvent: EventHandler<'guildCreate'> = {
  name: 'guildCreate',
  
  async execute(client, guild) {
    try {
      logger.info('Bot joined guild', {
        guildId: guild.id,
        guildName: guild.name,
        memberCount: guild.memberCount,
        ownerId: guild.ownerId,
      });

      // Create or update guild record
      await prisma.guild.upsert({
        where: { id: guild.id },
        update: {
          name: guild.name,
          iconUrl: guild.iconURL(),
          ownerId: guild.ownerId,
        },
        create: {
          id: guild.id,
          name: guild.name,
          iconUrl: guild.iconURL(),
          ownerId: guild.ownerId,
        },
      });

      // Create default guild settings
      await prisma.guildSettings.upsert({
        where: { guildId: guild.id },
        update: {},
        create: {
          guildId: guild.id,
          prefix: '!',
          language: 'en',
          timezone: 'UTC',
          
          // Default ticket settings
          ticketEnabled: true,
          useClaimButton: true,
          useCloseButton: true,
          enableFeedback: true,
          
          // Default colors
          primaryColor: '#5865F2',
          successColor: '#57F287',
          warningColor: '#FEE75C',
          errorColor: '#ED4245',
          
          // Default branding
          footerText: 'Lumi Bot - Your Discord Companion',
          authorName: 'Lumi',
          
          // Default messages
          welcomeMessage: 'Thank you for creating a ticket! Our team will assist you shortly.',
          feedbackMessage: 'Thank you for your feedback!',
        },
      });

      // Create default ticket categories
      const defaultCategories = [
        {
          name: 'General Support',
          description: 'General help and support questions',
          emoji: '🎫',
          prefix: 'general',
          position: 0,
        },
        {
          name: 'Technical Issues',
          description: 'Technical problems and bug reports',
          emoji: '🐛',
          prefix: 'tech',
          position: 1,
        },
      ];

      for (const category of defaultCategories) {
        await prisma.ticketCategory.create({
          data: {
            guildId: guild.id,
            ...category,
            welcomeMessage: 'Thank you for creating a ticket! Our team will assist you shortly.',
            enableFeedback: true,
            sendOpenDm: false,
            sendCloseDm: false,
            supportRoleIds: [],
            enabled: true,
          },
        });
      }

      // Create default premium entitlement (FREE plan)
      await prisma.entitlement.upsert({
        where: { guildId: guild.id },
        update: {},
        create: {
          guildId: guild.id,
          plan: 'FREE',
          status: 'ACTIVE',
          startedAt: new Date(),
          features: PREMIUM_CONFIG.PLANS.FREE.features,
          limits: PREMIUM_CONFIG.PLANS.FREE.limits,
        },
      });

      // Create or update guild owner member record
      try {
        const owner = await guild.fetchOwner();
        await client.getOrCreateMember(guild.id, owner.id);
      } catch (error) {
        logger.warn('Failed to fetch guild owner', error as Error, { guildId: guild.id });
      }

      // Log audit event
      await client.logAuditEvent(
        guild.id,
        'BOT_JOINED',
        undefined,
        undefined,
        {
          guildName: guild.name,
          memberCount: guild.memberCount,
        }
      );

      // Clear any cached data for this guild
      client.clearGuildCache(guild.id);

      logger.info('Guild setup completed', { guildId: guild.id });

    } catch (error) {
      logger.error('Failed to setup new guild', error as Error, {
        guildId: guild.id,
        guildName: guild.name,
      });
    }
  },
};

export default guildCreateEvent;
