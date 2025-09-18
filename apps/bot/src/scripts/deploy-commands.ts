/**
 * Deploy commands script
 */

import { env } from '@lumi/config';
import { logger } from '@lumi/shared';
import { CommandManager } from '../managers/CommandManager.js';
import { BotClient } from '../client/BotClient.js';
import { Client } from 'discord.js';
import { createRedisClient } from '../services/RedisService.js';

/**
 * Deploy commands to Discord
 */
async function deployCommands(): Promise<void> {
  try {
    logger.info('🚀 Starting command deployment...');

    // Create minimal client for command deployment
    const client = new Client({ intents: [] });
    const redis = createRedisClient();
    const botClient = new BotClient(client, redis);
    const commandManager = new CommandManager(botClient);

    // Load commands
    await commandManager.loadCommands();

    // Deploy commands
    const guildId = process.argv[2]; // Optional guild ID for guild-specific deployment
    await commandManager.deployCommands(guildId);

    // Cleanup
    await redis.quit();

    logger.info('✅ Command deployment completed successfully!');
    process.exit(0);
  } catch (error) {
    logger.error('❌ Command deployment failed', error as Error);
    process.exit(1);
  }
}

// Run the deployment
deployCommands();
