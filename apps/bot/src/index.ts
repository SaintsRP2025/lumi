/**
 * Lumi Bot - Main entry point
 */

import { Client, GatewayIntentBits, Partials, Collection } from 'discord.js';
import { env, connectPrisma, cleanup } from '@lumi/config';
import { logger } from '@lumi/shared';
import { BotClient } from './client/BotClient.js';
import { CommandManager } from './managers/CommandManager.js';
import { EventManager } from './managers/EventManager.js';
import { createRedisClient } from './services/RedisService.js';
import { QueueManager } from './services/QueueManager.js';

/**
 * Main bot instance
 */
let botClient: BotClient;

/**
 * Initialize the bot
 */
async function initialize(): Promise<void> {
  try {
    logger.info('Starting Lumi Bot...');

    // Connect to external services
    await connectPrisma();
    const redis = createRedisClient();
    await redis.ping();
    logger.info('Connected to Redis');

    // Create Discord client with optimized settings
    const client = new Client({
      intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.DirectMessages,
        GatewayIntentBits.GuildMessageReactions,
        GatewayIntentBits.GuildVoiceStates,
      ],
      partials: [
        Partials.Channel,
        Partials.Message,
        Partials.User,
        Partials.GuildMember,
        Partials.Reaction,
      ],
      shards: env.SHARD_ID !== undefined ? [env.SHARD_ID] : 'auto',
      failIfNotExists: false,
      allowedMentions: { 
        parse: ['users', 'roles'], 
        repliedUser: true 
      },
      presence: {
        activities: [{
          name: 'tickets and moderation',
          type: 0, // Playing
        }],
        status: 'online',
      },
      sweepers: {
        messages: {
          interval: 300, // 5 minutes
          lifetime: 1800, // 30 minutes
        },
        users: {
          interval: 900, // 15 minutes
          filter: () => user => user.bot && !client.users.cache.has(user.id),
        },
      },
    });

    // Create bot client wrapper
    botClient = new BotClient(client, redis);

    // Initialize managers
    const commandManager = new CommandManager(botClient);
    const eventManager = new EventManager(botClient);
    const queueManager = new QueueManager(redis);

    // Load commands and events
    await commandManager.loadCommands();
    await eventManager.loadEvents();
    await queueManager.initialize();

    // Register global error handlers
    process.on('unhandledRejection', (reason, promise) => {
      logger.error('Unhandled promise rejection', reason as Error, {
        promise: promise.toString(),
      });
    });

    process.on('uncaughtException', (error) => {
      logger.error('Uncaught exception', error);
      process.exit(1);
    });

    // Graceful shutdown handlers
    const gracefulShutdown = async (signal: string) => {
      logger.info(`Received ${signal}, shutting down gracefully...`);
      
      try {
        // Stop accepting new requests
        client.destroy();
        
        // Cleanup services
        await queueManager.close();
        await redis.quit();
        await cleanup();
        
        logger.info('Graceful shutdown completed');
        process.exit(0);
      } catch (error) {
        logger.error('Error during shutdown', error as Error);
        process.exit(1);
      }
    };

    process.on('SIGINT', () => gracefulShutdown('SIGINT'));
    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

    // Login to Discord
    await client.login(env.DISCORD_TOKEN);

    logger.info('Lumi Bot started successfully!');
  } catch (error) {
    logger.error('Failed to start bot', error as Error);
    process.exit(1);
  }
}

// Start the bot
initialize();
