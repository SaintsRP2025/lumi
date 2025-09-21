import { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, StringSelectMenuBuilder, ChatInputCommandInteraction } from 'discord.js';
import { PermissionFlagsBits } from 'discord.js';
import { COLORS, EMOJIS, formatUser } from '@lumi/shared';
import { CommandCategory, type Command, type CommandContext } from '../../domain/commands/types';
import { TicketService } from '../../domain/services/ticket-service';
import { createLogger } from '../../infra/logger';

const logger = createLogger('ticket-command');

export default {
  data: new SlashCommandBuilder()
    .setName('ticket')
    .setDescription('Create a support ticket')
    .addStringOption(option =>
      option.setName('subject')
        .setDescription('Brief description of your issue (optional)')
        .setRequired(false)
        .setMaxLength(100)
    ),

  category: CommandCategory.TICKETS,

  async execute(interaction: ChatInputCommandInteraction, context: CommandContext): Promise<void> {
    try {
      const { settings } = context;
      const subject = interaction.options.getString('subject');

      // Parse ticket categories from settings
      const categories = Array.isArray(settings.ticketCategories) 
        ? settings.ticketCategories 
        : JSON.parse(settings.ticketCategories || '[]');

      if (!categories || categories.length === 0) {
        const embed = new EmbedBuilder()
          .setTitle(`${EMOJIS.ERROR} Ticket System Not Configured`)
          .setDescription('The ticket system has not been set up for this server. Please contact an administrator.')
          .setColor(COLORS.ERROR);

        return interaction.reply({ embeds: [embed], ephemeral: true });
      }

      // Check if user already has open tickets
      const ticketService = new TicketService();
      const existingTickets = await ticketService.getUserOpenTickets(context.guildId, context.userId);
      
      if (existingTickets.length > 0) {
        const embed = new EmbedBuilder()
          .setTitle(`${EMOJIS.WARNING} Existing Ticket`)
          .setDescription(`You already have an open ticket: <#${existingTickets[0].channelId}>`)
          .setColor(COLORS.WARNING);

        return interaction.reply({ embeds: [embed], ephemeral: true });
      }

      // If only one category, create ticket directly
      if (categories.length === 1) {
        await ticketService.createTicket({
          guildId: context.guildId,
          userId: context.userId,
          category: categories[0],
          subject,
          interaction,
        });
        return;
      }

      // Show category selection
      const categoryOptions = categories.map((category: any) => ({
        label: category.name,
        description: category.description || `Create a ${category.name} ticket`,
        value: category.id,
        emoji: category.emoji || EMOJIS.TICKET,
      }));

      const selectMenu = new StringSelectMenuBuilder()
        .setCustomId(`ticket_category_${context.userId}`)
        .setPlaceholder('Select a ticket category')
        .addOptions(categoryOptions);

      const row = new ActionRowBuilder<StringSelectMenuBuilder>()
        .addComponents(selectMenu);

      const embed = new EmbedBuilder()
        .setTitle(`${EMOJIS.TICKET} Create a Support Ticket`)
        .setDescription('Please select a category for your ticket.')
        .addFields({
          name: 'Subject',
          value: subject || 'Not specified',
          inline: true,
        })
        .setColor(COLORS.TICKET);

      if (settings.useWorkHours) {
        const workHours = JSON.parse(settings.workHours || '{}');
        const timezone = settings.timezone || 'UTC';
        
        embed.addFields({
          name: 'Support Hours',
          value: `Our team is available during business hours (${timezone}).`,
          inline: false,
        });
      }

      await interaction.reply({
        embeds: [embed],
        components: [row],
        ephemeral: true,
      });

      logger.info({ 
        guildId: context.guildId, 
        userId: context.userId, 
        subject 
      }, 'Ticket creation initiated');

    } catch (error) {
      logger.error({ error, guildId: context.guildId, userId: context.userId }, 'Failed to execute ticket command');
      
      const embed = new EmbedBuilder()
        .setTitle(`${EMOJIS.ERROR} Error`)
        .setDescription('Failed to create ticket. Please try again later.')
        .setColor(COLORS.ERROR);

      if (interaction.replied || interaction.deferred) {
        await interaction.followUp({ embeds: [embed], ephemeral: true });
      } else {
        await interaction.reply({ embeds: [embed], ephemeral: true });
      }
    }
  },
} as Command;
