import { 
  ChatInputCommandInteraction, 
  StringSelectMenuInteraction,
  ChannelType, 
  EmbedBuilder, 
  ActionRowBuilder, 
  ButtonBuilder, 
  ButtonStyle,
  PermissionFlagsBits,
  OverwriteResolvable
} from 'discord.js';
import { prisma, COLORS, EMOJIS, formatUser, generateTicketId } from '@lumi/shared';
import { createLogger } from '../../infra/logger';

const logger = createLogger('ticket-service');

interface CreateTicketOptions {
  guildId: string;
  userId: string;
  category: any;
  subject?: string;
  interaction: ChatInputCommandInteraction | StringSelectMenuInteraction;
}

export class TicketService {
  /**
   * Create a new ticket
   */
  async createTicket(options: CreateTicketOptions): Promise<void> {
    const { guildId, userId, category, subject, interaction } = options;

    try {
      // Get the guild
      const guild = interaction.guild;
      if (!guild) throw new Error('Guild not found');

      // Get guild settings
      const settings = await prisma.guildSettings.findUnique({
        where: { guildId },
      });

      if (!settings) throw new Error('Guild settings not found');

      // Get next ticket number
      const ticketCount = await prisma.ticket.count({ where: { guildId } });
      const ticketId = generateTicketId(category.name, ticketCount + 1);

      // Create channel permissions
      const permissions: OverwriteResolvable[] = [
        {
          id: guild.id, // @everyone
          deny: [PermissionFlagsBits.ViewChannel],
        },
        {
          id: userId, // Ticket creator
          allow: [
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.SendMessages,
            PermissionFlagsBits.ReadMessageHistory,
            PermissionFlagsBits.AttachFiles,
            PermissionFlagsBits.EmbedLinks,
          ],
        },
        {
          id: guild.members.me!.id, // Bot
          allow: [
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.SendMessages,
            PermissionFlagsBits.ReadMessageHistory,
            PermissionFlagsBits.ManageChannels,
            PermissionFlagsBits.AttachFiles,
            PermissionFlagsBits.EmbedLinks,
            PermissionFlagsBits.ManageMessages,
          ],
        },
      ];

      // Add support roles
      if (category.supportRoleIds && Array.isArray(category.supportRoleIds)) {
        for (const roleId of category.supportRoleIds) {
          permissions.push({
            id: roleId,
            allow: [
              PermissionFlagsBits.ViewChannel,
              PermissionFlagsBits.SendMessages,
              PermissionFlagsBits.ReadMessageHistory,
              PermissionFlagsBits.AttachFiles,
              PermissionFlagsBits.EmbedLinks,
            ],
          });
        }
      }

      // Add admin and support roles from guild settings
      const allSupportRoles = [
        ...settings.adminRoleIds,
        ...settings.moderatorRoleIds,
        ...settings.supportRoleIds,
      ];

      for (const roleId of allSupportRoles) {
        if (!permissions.some(p => p.id === roleId)) {
          permissions.push({
            id: roleId,
            allow: [
              PermissionFlagsBits.ViewChannel,
              PermissionFlagsBits.SendMessages,
              PermissionFlagsBits.ReadMessageHistory,
              PermissionFlagsBits.AttachFiles,
              PermissionFlagsBits.EmbedLinks,
            ],
          });
        }
      }

      // Create the channel
      const channel = await guild.channels.create({
        name: ticketId,
        type: ChannelType.GuildText,
        parent: category.categoryChannelId || settings.ticketParentCategoryId || undefined,
        permissionOverwrites: permissions,
        topic: `Ticket created by ${formatUser(userId)} | Category: ${category.name}${subject ? ` | Subject: ${subject}` : ''}`,
      });

      // Create ticket in database
      const ticket = await prisma.ticket.create({
        data: {
          ticketId,
          guildId,
          channelId: channel.id,
          userId,
          category: category.name,
          subject,
          status: 'OPEN',
        },
      });

      // Create welcome embed
      const welcomeEmbed = new EmbedBuilder()
        .setTitle(`${EMOJIS.TICKET} Ticket Created`)
        .setDescription(category.welcomeMessage || 'Thank you for creating a ticket! Our team will be with you shortly.')
        .addFields(
          { name: 'Ticket ID', value: ticketId, inline: true },
          { name: 'Category', value: category.name, inline: true },
          { name: 'Created by', value: formatUser(userId), inline: true }
        )
        .setColor(category.color || COLORS.TICKET)
        .setTimestamp();

      if (subject) {
        welcomeEmbed.addFields({ name: 'Subject', value: subject, inline: false });
      }

      // Create action buttons
      const buttons = new ActionRowBuilder<ButtonBuilder>();

      if (settings.useClaimButton) {
        buttons.addComponents(
          new ButtonBuilder()
            .setCustomId(`ticket_claim_${ticket.id}`)
            .setLabel('Claim')
            .setEmoji(EMOJIS.CLAIM)
            .setStyle(ButtonStyle.Secondary)
        );
      }

      if (settings.useCloseButton) {
        buttons.addComponents(
          new ButtonBuilder()
            .setCustomId(`ticket_close_${ticket.id}`)
            .setLabel('Close')
            .setEmoji(EMOJIS.CLOSE)
            .setStyle(ButtonStyle.Danger)
        );
      }

      // Send welcome message
      const components = buttons.components.length > 0 ? [buttons] : [];
      await channel.send({
        content: formatUser(userId),
        embeds: [welcomeEmbed],
        components,
      });

      // Send confirmation to user
      const confirmEmbed = new EmbedBuilder()
        .setTitle(`${EMOJIS.SUCCESS} Ticket Created`)
        .setDescription(`Your ticket has been created: ${channel}`)
        .setColor(COLORS.SUCCESS);

      if (interaction.replied || interaction.deferred) {
        await interaction.followUp({ embeds: [confirmEmbed], ephemeral: true });
      } else {
        await interaction.reply({ embeds: [confirmEmbed], ephemeral: true });
      }

      // Log ticket creation
      logger.info({
        ticketId,
        guildId,
        userId,
        channelId: channel.id,
        category: category.name,
        subject,
      }, 'Ticket created successfully');

      // Send DM if enabled
      if (category.dmOnOpen) {
        try {
          const user = await guild.members.fetch(userId);
          await user.send({
            embeds: [
              new EmbedBuilder()
                .setTitle(`${EMOJIS.TICKET} Ticket Created`)
                .setDescription(`Your ticket has been created in **${guild.name}**`)
                .addFields(
                  { name: 'Ticket', value: `${channel}`, inline: true },
                  { name: 'Category', value: category.name, inline: true }
                )
                .setColor(COLORS.TICKET)
            ],
          });
        } catch (error) {
          logger.warn({ userId, error }, 'Failed to send ticket creation DM');
        }
      }

    } catch (error) {
      logger.error({ error, guildId, userId }, 'Failed to create ticket');
      
      const errorEmbed = new EmbedBuilder()
        .setTitle(`${EMOJIS.ERROR} Error Creating Ticket`)
        .setDescription('Failed to create your ticket. Please try again or contact an administrator.')
        .setColor(COLORS.ERROR);

      if (interaction.replied || interaction.deferred) {
        await interaction.followUp({ embeds: [errorEmbed], ephemeral: true });
      } else {
        await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
      }

      throw error;
    }
  }

  /**
   * Get user's open tickets
   */
  async getUserOpenTickets(guildId: string, userId: string) {
    return prisma.ticket.findMany({
      where: {
        guildId,
        userId,
        status: {
          in: ['OPEN', 'CLAIMED'],
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  /**
   * Claim a ticket
   */
  async claimTicket(ticketId: string, claimerId: string) {
    try {
      const ticket = await prisma.ticket.update({
        where: { id: ticketId },
        data: {
          status: 'CLAIMED',
          claimedBy: claimerId,
          claimedAt: new Date(),
        },
      });

      logger.info({ ticketId, claimerId }, 'Ticket claimed');
      return ticket;
    } catch (error) {
      logger.error({ error, ticketId, claimerId }, 'Failed to claim ticket');
      throw error;
    }
  }

  /**
   * Close a ticket
   */
  async closeTicket(ticketId: string, closerId: string, reason?: string) {
    try {
      const ticket = await prisma.ticket.update({
        where: { id: ticketId },
        data: {
          status: 'CLOSED',
          closedBy: closerId,
          closedAt: new Date(),
          closeReason: reason,
        },
      });

      logger.info({ ticketId, closerId, reason }, 'Ticket closed');
      return ticket;
    } catch (error) {
      logger.error({ error, ticketId, closerId }, 'Failed to close ticket');
      throw error;
    }
  }

  /**
   * Get ticket by channel ID
   */
  async getTicketByChannel(channelId: string) {
    return prisma.ticket.findUnique({
      where: { channelId },
    });
  }

  /**
   * Get ticket statistics for a guild
   */
  async getGuildTicketStats(guildId: string) {
    const [total, open, claimed, closed] = await Promise.all([
      prisma.ticket.count({ where: { guildId } }),
      prisma.ticket.count({ where: { guildId, status: 'OPEN' } }),
      prisma.ticket.count({ where: { guildId, status: 'CLAIMED' } }),
      prisma.ticket.count({ where: { guildId, status: 'CLOSED' } }),
    ]);

    return { total, open, claimed, closed };
  }
}
