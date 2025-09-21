import { Client, GatewayIntentBits, Partials, Collection, REST, Routes } from 'discord.js';
import { config } from '@lumi/config';
import { createLogger } from './infra/logger';
import { CommandManager } from './adapters/discord/commands/command-manager';
import { EventManager } from './adapters/discord/events/event-manager';
import { QueueManager } from './infra/queue-manager';
import { CacheManager } from './infra/cache-manager';
import type { Command } from './domain/commands/types';

const logger = createLogger('bot');

export class Bot {
  private client: Client;
  private commandManager: CommandManager;
  private eventManager: EventManager;
  private queueManager: QueueManager;
  private cacheManager: CacheManager;
  private commands = new Collection<string, Command>();

  constructor() {
    // Initialize Discord client with required intents
    this.client = new Client({
      intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.DirectMessages,
        GatewayIntentBits.GuildMessageReactions,
        GatewayIntentBits.GuildVoiceStates,
        GatewayIntentBits.GuildInvites,
      ],
      partials: [
        Partials.Channel,
        Partials.Message,
        Partials.User,
        Partials.GuildMember,
        Partials.Reaction,
      ],
      presence: {
        activities: [
          {
            name: 'tickets and moderation',
            type: 0, // Playing
          },
        ],
        status: 'online',
      },
      sweepers: {
        messages: {
          interval: 300, // 5 minutes
          lifetime: 1800, // 30 minutes
        },
        users: {
          interval: 900, // 15 minutes
          filter: () => (user) => user.bot && !this.client.users.cache.has(user.id),
        },
      },
      rest: {
        retries: 3,
        timeout: 15000,
      },
      failIfNotExists: false,
      allowedMentions: {
        parse: ['users', 'roles'],
        repliedUser: true,
      },
    });

    // Initialize managers
    this.queueManager = new QueueManager();
    this.cacheManager = new CacheManager();
    this.commandManager = new CommandManager(this.client, this.commands);
    this.eventManager = new EventManager(this.client, this.queueManager, this.cacheManager);
  }

  async start(): Promise<void> {
    try {
      logger.info('🔧 Initializing bot components...');

      // Initialize infrastructure
      await this.queueManager.connect();
      await this.cacheManager.connect();

      // Load commands and events
      await this.commandManager.loadCommands();
      await this.eventManager.loadEvents();

      // Register slash commands with Discord
      await this.registerCommands();

      // Login to Discord
      await this.client.login(config.discord.token);

      logger.info('✅ Bot initialization complete');
    } catch (error) {
      logger.error({ error }, '❌ Failed to start bot');
      throw error;
    }
  }

  async stop(): Promise<void> {
    logger.info('🛑 Stopping bot...');

    try {
      // Destroy Discord client
      this.client.destroy();

      // Close connections
      await this.queueManager.disconnect();
      await this.cacheManager.disconnect();

      logger.info('✅ Bot stopped gracefully');
    } catch (error) {
      logger.error({ error }, '❌ Error during bot shutdown');
      throw error;
    }
  }

  private async registerCommands(): Promise<void> {
    try {
      const rest = new REST({ version: '10' }).setToken(config.discord.token);
      
      const commands = this.commands.map(command => command.data.toJSON());
      
      logger.info({ count: commands.length }, '📝 Registering slash commands...');

      if (config.app.nodeEnv === 'development') {
        // Register commands to a specific guild for faster updates during development
        const testGuildId = process.env.TEST_GUILD_ID;
        if (testGuildId) {
          await rest.put(
            Routes.applicationGuildCommands(config.discord.clientId, testGuildId),
            { body: commands }
          );
          logger.info({ guildId: testGuildId }, '✅ Guild commands registered');
        } else {
          logger.warn('⚠️ TEST_GUILD_ID not set, registering global commands (slow in dev)');
          await rest.put(
            Routes.applicationCommands(config.discord.clientId),
            { body: commands }
          );
        }
      } else {
        // Register global commands in production
        await rest.put(
          Routes.applicationCommands(config.discord.clientId),
          { body: commands }
        );
        logger.info('✅ Global commands registered');
      }
    } catch (error) {
      logger.error({ error }, '❌ Failed to register commands');
      throw error;
    }
  }

  // Getters for managers (for use in commands/events)
  get queueService() {
    return this.queueManager;
  }

  get cacheService() {
    return this.cacheManager;
  }
}
