/**
 * Command management and execution
 */

import { readdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { 
  Collection, 
  REST, 
  Routes,
  CommandInteraction,
  AutocompleteInteraction,
} from 'discord.js';
import { env } from '@lumi/config';
import { logger, createErrorEmbed, createErrorResponse } from '@lumi/shared';
import type { BotClient } from '../client/BotClient.js';
import type { SlashCommand, CommandContext, CommandError } from '../types/Command.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/**
 * Manages bot commands and their execution
 */
export class CommandManager {
  private client: BotClient;
  private commands = new Collection<string, SlashCommand>();
  private cooldowns = new Collection<string, Collection<string, number>>();

  constructor(client: BotClient) {
    this.client = client;
  }

  /**
   * Load all commands from the commands directory
   */
  async loadCommands(): Promise<void> {
    try {
      const commandsPath = join(__dirname, '..', 'commands');
      const commandFolders = readdirSync(commandsPath, { withFileTypes: true })
        .filter(dirent => dirent.isDirectory())
        .map(dirent => dirent.name);

      let loadedCount = 0;

      for (const folder of commandFolders) {
        const folderPath = join(commandsPath, folder);
        const commandFiles = readdirSync(folderPath)
          .filter(file => file.endsWith('.js') || file.endsWith('.ts'));

        for (const file of commandFiles) {
          try {
            const filePath = join(folderPath, file);
            const { default: command } = await import(filePath);

            if (this.isValidCommand(command)) {
              this.commands.set(command.data.name, command);
              this.client.commands.set(command.data.name, command);
              loadedCount++;
              
              logger.debug('Loaded command', { 
                name: command.data.name, 
                category: folder 
              });
            } else {
              logger.warn('Invalid command structure', { file: filePath });
            }
          } catch (error) {
            logger.error('Failed to load command', error as Error, { 
              file: join(folder, file) 
            });
          }
        }
      }

      logger.info(`📋 Loaded ${loadedCount} commands`);
    } catch (error) {
      logger.error('Failed to load commands', error as Error);
      throw error;
    }
  }

  /**
   * Deploy commands to Discord
   */
  async deployCommands(guildId?: string): Promise<void> {
    try {
      const rest = new REST({ version: '10' }).setToken(env.DISCORD_TOKEN);
      const commands = this.commands.map(command => command.data.toJSON());

      logger.info('🚀 Deploying application commands...', { 
        count: commands.length,
        guild: guildId || 'global'
      });

      const route = guildId
        ? Routes.applicationGuildCommands(env.DISCORD_CLIENT_ID, guildId)
        : Routes.applicationCommands(env.DISCORD_CLIENT_ID);

      const data = await rest.put(route, { body: commands }) as unknown[];

      logger.info(`✅ Successfully deployed ${data.length} application commands`);
    } catch (error) {
      logger.error('Failed to deploy commands', error as Error);
      throw error;
    }
  }

  /**
   * Handle command interaction
   */
  async handleCommand(interaction: CommandInteraction): Promise<void> {
    if (!interaction.inGuild()) {
      await interaction.reply(createErrorResponse('This command can only be used in a server.'));
      return;
    }

    const command = this.commands.get(interaction.commandName);
    if (!command) {
      await interaction.reply(createErrorResponse('Command not found.'));
      return;
    }

    try {
      // Get guild settings and entitlement
      const { settings, entitlement } = await this.client.getGuildWithSettings(interaction.guildId!);
      
      if (!settings) {
        await interaction.reply(createErrorResponse(
          'Guild settings not found. Please contact an administrator.'
        ));
        return;
      }

      // Validate command execution
      const validationResult = await this.validateCommand(command, interaction, settings, entitlement);
      if (!validationResult.success) {
        await interaction.reply(createErrorResponse(validationResult.message!));
        return;
      }

      // Check cooldowns
      const cooldownResult = this.checkCooldown(command, interaction.user.id, interaction.guildId!);
      if (!cooldownResult.success) {
        await interaction.reply(createErrorResponse(cooldownResult.message!));
        return;
      }

      // Create command context
      const context: CommandContext = {
        client: this.client,
        interaction,
        settings,
        entitlement,
      };

      // Execute command
      await command.execute(context);

      // Set cooldown
      this.setCooldown(command, interaction.user.id, interaction.guildId!);

      // Log command usage
      await this.logCommandUsage(interaction, command);

    } catch (error) {
      logger.error('Command execution failed', error as Error, {
        command: interaction.commandName,
        user: interaction.user.id,
        guild: interaction.guildId,
      });

      const errorEmbed = createErrorEmbed(
        'Command Error',
        'An error occurred while executing this command. Please try again later.'
      );

      if (interaction.replied || interaction.deferred) {
        await interaction.followUp({ embeds: [errorEmbed], ephemeral: true });
      } else {
        await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
      }
    }
  }

  /**
   * Handle autocomplete interaction
   */
  async handleAutocomplete(interaction: AutocompleteInteraction): Promise<void> {
    const command = this.commands.get(interaction.commandName);
    
    if (!command?.autocomplete) {
      return;
    }

    try {
      await command.autocomplete(interaction);
    } catch (error) {
      logger.error('Autocomplete execution failed', error as Error, {
        command: interaction.commandName,
        user: interaction.user.id,
        guild: interaction.guildId,
      });
    }
  }

  /**
   * Validate command execution requirements
   */
  private async validateCommand(
    command: SlashCommand,
    interaction: CommandInteraction,
    settings: any,
    entitlement: any
  ): Promise<{ success: boolean; message?: string; error?: CommandError }> {
    const member = interaction.member;
    const guild = interaction.guild;

    if (!member || !guild) {
      return {
        success: false,
        error: 'GUILD_ONLY' as CommandError,
        message: 'This command can only be used in a server.',
      };
    }

    // Check guild-only requirement
    if (command.guildOnly && !interaction.inGuild()) {
      return {
        success: false,
        error: 'GUILD_ONLY' as CommandError,
        message: 'This command can only be used in a server.',
      };
    }

    // Check owner-only requirement
    if (command.ownerOnly && guild.ownerId !== interaction.user.id) {
      return {
        success: false,
        error: 'OWNER_ONLY' as CommandError,
        message: 'This command can only be used by the server owner.',
      };
    }

    // Check premium requirement
    if (command.premiumOnly) {
      const hasAccess = await this.client.hasFeatureAccess(guild.id, 'premiumCommand');
      if (!hasAccess) {
        return {
          success: false,
          error: 'PREMIUM_ONLY' as CommandError,
          message: 'This command requires a premium subscription.',
        };
      }
    }

    // Check required features
    if (command.requiredFeatures) {
      for (const feature of command.requiredFeatures) {
        const hasAccess = await this.client.hasFeatureAccess(guild.id, feature);
        if (!hasAccess) {
          return {
            success: false,
            error: 'FEATURE_DISABLED' as CommandError,
            message: `This command requires the ${feature} feature.`,
          };
        }
      }
    }

    // Check user permissions
    if (command.permissions) {
      const hasPermission = command.permissions.some(permission => 
        (member as any).permissions.has(permission)
      );
      
      if (!hasPermission && !this.client.hasPermission(member as any, settings, 'admin')) {
        return {
          success: false,
          error: 'MISSING_PERMISSIONS' as CommandError,
          message: 'You do not have permission to use this command.',
        };
      }
    }

    // Check bot permissions
    if (command.botPermissions) {
      const botMember = guild.members.me;
      if (botMember) {
        const hasPermission = command.botPermissions.every(permission =>
          botMember.permissions.has(permission)
        );

        if (!hasPermission) {
          return {
            success: false,
            error: 'MISSING_BOT_PERMISSIONS' as CommandError,
            message: 'I do not have the required permissions to execute this command.',
          };
        }
      }
    }

    return { success: true };
  }

  /**
   * Check command cooldown
   */
  private checkCooldown(
    command: SlashCommand,
    userId: string,
    guildId: string
  ): { success: boolean; message?: string } {
    if (!command.cooldown) {
      return { success: true };
    }

    const cooldownKey = `${command.data.name}:${guildId}`;
    
    if (!this.cooldowns.has(cooldownKey)) {
      this.cooldowns.set(cooldownKey, new Collection());
    }

    const now = Date.now();
    const timestamps = this.cooldowns.get(cooldownKey)!;
    const cooldownAmount = command.cooldown * 1000;

    if (timestamps.has(userId)) {
      const expirationTime = timestamps.get(userId)! + cooldownAmount;

      if (now < expirationTime) {
        const timeLeft = (expirationTime - now) / 1000;
        return {
          success: false,
          message: `Please wait ${timeLeft.toFixed(1)} more seconds before using this command again.`,
        };
      }
    }

    return { success: true };
  }

  /**
   * Set command cooldown
   */
  private setCooldown(command: SlashCommand, userId: string, guildId: string): void {
    if (!command.cooldown) return;

    const cooldownKey = `${command.data.name}:${guildId}`;
    const timestamps = this.cooldowns.get(cooldownKey) || new Collection();
    
    timestamps.set(userId, Date.now());
    this.cooldowns.set(cooldownKey, timestamps);

    // Clean up expired cooldowns
    setTimeout(() => {
      timestamps.delete(userId);
    }, command.cooldown * 1000);
  }

  /**
   * Log command usage for analytics
   */
  private async logCommandUsage(
    interaction: CommandInteraction,
    command: SlashCommand
  ): Promise<void> {
    try {
      await this.client.logAuditEvent(
        interaction.guildId!,
        'COMMAND_USED',
        interaction.user.id,
        undefined,
        {
          command: command.data.name,
          options: interaction.options.data,
        }
      );
    } catch (error) {
      logger.error('Failed to log command usage', error as Error);
    }
  }

  /**
   * Validate command structure
   */
  private isValidCommand(command: unknown): command is SlashCommand {
    return (
      typeof command === 'object' &&
      command !== null &&
      'data' in command &&
      'execute' in command &&
      typeof (command as SlashCommand).execute === 'function'
    );
  }

  /**
   * Get command by name
   */
  getCommand(name: string): SlashCommand | undefined {
    return this.commands.get(name);
  }

  /**
   * Get all commands
   */
  getAllCommands(): Collection<string, SlashCommand> {
    return this.commands;
  }

  /**
   * Get commands by category
   */
  getCommandsByCategory(category: string): SlashCommand[] {
    return this.commands
      .filter(command => command.data.name.startsWith(category))
      .map(command => command);
  }
}
