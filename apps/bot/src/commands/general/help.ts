/**
 * Help command - shows available commands and bot information
 */

import { 
  SlashCommandBuilder, 
  ActionRowBuilder, 
  StringSelectMenuBuilder,
  EmbedBuilder,
} from 'discord.js';
import { BOT_CONFIG } from '@lumi/config';
import { createInfoEmbed, createSelectMenuRow } from '@lumi/shared';
import type { SlashCommand, CommandContext } from '../../types/Command.js';

/**
 * Help command implementation
 */
const helpCommand: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('help')
    .setDescription('Get help and information about the bot')
    .addStringOption(option =>
      option
        .setName('category')
        .setDescription('Select a specific category to view')
        .setRequired(false)
        .addChoices(
          { name: 'General', value: 'general' },
          { name: 'Tickets', value: 'tickets' },
          { name: 'Moderation', value: 'moderation' },
          { name: 'Admin', value: 'admin' },
          { name: 'Premium', value: 'premium' }
        )
    )
    .setDMPermission(true),

  cooldown: 10, // 10 seconds
  guildOnly: false,

  async execute(context: CommandContext) {
    const { interaction, client, settings } = context;
    
    const category = interaction.options.getString('category');
    
    if (category) {
      // Show specific category help
      await showCategoryHelp(interaction, category, client);
    } else {
      // Show general help with category selector
      await showGeneralHelp(interaction, client, settings);
    }
  },
};

/**
 * Show general help overview
 */
async function showGeneralHelp(interaction: any, client: any, settings: any): Promise<void> {
  const stats = client.getStats();
  
  const embed = createInfoEmbed(
    '🤖 Lumi Bot Help',
    'Welcome to Lumi! I\'m here to help manage your Discord server with tickets, moderation, and more.'
  )
    .addFields(
      {
        name: '🎫 Tickets',
        value: 'Create and manage support tickets',
        inline: true,
      },
      {
        name: '🛡️ Moderation',
        value: 'Keep your server safe and organized',
        inline: true,
      },
      {
        name: '⚙️ Administration',
        value: 'Configure bot settings and features',
        inline: true,
      },
      {
        name: '💎 Premium',
        value: 'Unlock advanced features',
        inline: true,
      },
      {
        name: '🌐 Web Dashboard',
        value: 'Manage everything from your browser',
        inline: true,
      },
      {
        name: '📊 Statistics',
        value: `Serving ${stats.guilds} servers with ${stats.commands} commands`,
        inline: true,
      }
    )
    .addFields({
      name: '📚 Quick Start',
      value: [
        '• Use `/ticket` to create a support ticket',
        '• Use `/settings` to configure the bot',
        '• Use `/help <category>` for detailed help',
        '• Visit our web dashboard for advanced configuration',
      ].join('\n'),
    })
    .setColor(BOT_CONFIG.COLORS.PRIMARY)
    .setTimestamp();

  // Add footer with guild-specific information
  if (interaction.inGuild() && settings) {
    embed.setFooter({
      text: `Prefix: ${settings.prefix} | ${settings.footerText || 'Lumi Bot'}`,
      iconURL: settings.footerIconUrl || undefined,
    });
  }

  // Create category selection menu
  const selectMenu = new StringSelectMenuBuilder()
    .setCustomId('help_category')
    .setPlaceholder('Select a category for detailed help')
    .addOptions([
      {
        label: 'General Commands',
        description: 'Basic bot commands and utilities',
        value: 'general',
        emoji: '🔧',
      },
      {
        label: 'Ticket System',
        description: 'Create and manage support tickets',
        value: 'tickets',
        emoji: '🎫',
      },
      {
        label: 'Moderation',
        description: 'Keep your server safe and organized',
        value: 'moderation',
        emoji: '🛡️',
      },
      {
        label: 'Administration',
        description: 'Configure bot settings and permissions',
        value: 'admin',
        emoji: '⚙️',
      },
      {
        label: 'Premium Features',
        description: 'Advanced features for premium subscribers',
        value: 'premium',
        emoji: '💎',
      },
    ]);

  const row = createSelectMenuRow(selectMenu);

  await interaction.reply({
    embeds: [embed],
    components: [row],
    ephemeral: true,
  });
}

/**
 * Show help for a specific category
 */
async function showCategoryHelp(interaction: any, category: string, client: any): Promise<void> {
  const commands = client.commands;
  const categoryCommands = commands.filter((cmd: any) => 
    cmd.data.name.startsWith(category) || getCategoryFromName(cmd.data.name) === category
  );

  const embed = new EmbedBuilder()
    .setTitle(`📚 ${capitalize(category)} Commands`)
    .setColor(BOT_CONFIG.COLORS.INFO)
    .setTimestamp();

  if (categoryCommands.size === 0) {
    embed.setDescription(`No commands found in the ${category} category.`);
  } else {
    const commandList = categoryCommands.map((cmd: any) => 
      `\`/${cmd.data.name}\` - ${cmd.data.description}`
    ).join('\n');

    embed.setDescription(commandList);
  }

  // Add category-specific information
  switch (category) {
    case 'tickets':
      embed.addFields({
        name: '🎯 Getting Started',
        value: [
          '1. Use `/ticket` to create your first ticket',
          '2. Configure categories with `/settings tickets`',
          '3. Set up support roles for staff access',
          '4. Customize messages and branding',
        ].join('\n'),
      });
      break;

    case 'moderation':
      embed.addFields({
        name: '🛡️ Moderation Features',
        value: [
          '• Warn, mute, kick, and ban members',
          '• Automated moderation with configurable rules',
          '• Comprehensive audit logging',
          '• Temporary punishments with auto-expiry',
        ].join('\n'),
      });
      break;

    case 'admin':
      embed.addFields({
        name: '⚙️ Configuration',
        value: [
          '• Bot prefix and language settings',
          '• Role permissions and access control',
          '• Channel configurations',
          '• Custom branding and messages',
        ].join('\n'),
      });
      break;

    case 'premium':
      embed.addFields({
        name: '💎 Premium Benefits',
        value: [
          '• Increased limits and quotas',
          '• Advanced automation features',
          '• Priority support',
          '• Custom branding options',
        ].join('\n'),
      });
      break;
  }

  await interaction.reply({
    embeds: [embed],
    ephemeral: true,
  });
}

/**
 * Get category from command name
 */
function getCategoryFromName(name: string): string {
  if (name.startsWith('ticket')) return 'tickets';
  if (name.startsWith('mod') || name.startsWith('warn') || name.startsWith('ban')) return 'moderation';
  if (name.startsWith('settings') || name.startsWith('config')) return 'admin';
  if (name.includes('premium')) return 'premium';
  return 'general';
}

/**
 * Capitalize first letter
 */
function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

export default helpCommand;
