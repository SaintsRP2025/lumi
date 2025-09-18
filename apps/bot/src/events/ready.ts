/**
 * Bot ready event handler
 */

import { ActivityType } from 'discord.js';
import { logger } from '@lumi/shared';
import type { EventHandler } from '../types/Event.js';

/**
 * Handle bot ready event
 */
const readyEvent: EventHandler<'ready'> = {
  name: 'ready',
  once: true,
  
  async execute(client) {
    if (!client.client.user) return;

    logger.info('Bot is ready!', {
      tag: client.client.user.tag,
      id: client.client.user.id,
      guilds: client.client.guilds.cache.size,
      users: client.client.users.cache.size,
    });

    // Set bot presence
    client.client.user.setPresence({
      activities: [{
        name: `${client.client.guilds.cache.size} servers | /help`,
        type: ActivityType.Watching,
      }],
      status: 'online',
    });

    // Update presence every 5 minutes
    setInterval(() => {
      if (client.client.user) {
        client.client.user.setPresence({
          activities: [{
            name: `${client.client.guilds.cache.size} servers | /help`,
            type: ActivityType.Watching,
          }],
          status: 'online',
        });
      }
    }, 5 * 60 * 1000);

    // Log bot statistics
    const stats = client.getStats();
    logger.info('Bot statistics', {
      guilds: stats.guilds,
      users: stats.users,
      commands: stats.commands,
      memoryUsage: `${Math.round(stats.memoryUsage.heapUsed / 1024 / 1024)}MB`,
    });
  },
};

export default readyEvent;
