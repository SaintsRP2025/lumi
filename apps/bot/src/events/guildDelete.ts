/**
 * Guild delete event handler - when bot leaves a guild
 */

import { logger } from '@lumi/shared';
import type { EventHandler } from '../types/Event.js';

/**
 * Handle guild delete events (bot leaves a guild)
 */
const guildDeleteEvent: EventHandler<'guildDelete'> = {
  name: 'guildDelete',
  
  async execute(client, guild) {
    try {
      logger.info('Bot left guild', {
        guildId: guild.id,
        guildName: guild.name,
        memberCount: guild.memberCount,
      });

      // Note: We don't delete data immediately in case the bot is re-added
      // Data cleanup can be handled by a scheduled job for guilds that have been
      // inactive for an extended period

      // Log audit event if we can still access the guild
      try {
        await client.logAuditEvent(
          guild.id,
          'BOT_LEFT',
          undefined,
          undefined,
          {
            guildName: guild.name,
            memberCount: guild.memberCount,
          }
        );
      } catch (error) {
        // This might fail if we no longer have access to the guild
        logger.debug('Could not log audit event for guild leave', error as Error);
      }

      // Clear cached data for this guild
      client.clearGuildCache(guild.id);

      logger.info('Guild cleanup completed', { guildId: guild.id });

    } catch (error) {
      logger.error('Failed to handle guild leave', error as Error, {
        guildId: guild.id,
        guildName: guild.name,
      });
    }
  },
};

export default guildDeleteEvent;
