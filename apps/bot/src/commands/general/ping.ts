/**
 * Ping command - tests bot responsiveness
 */

import { SlashCommandBuilder } from 'discord.js';
import { createSuccessEmbed, createInfoEmbed, formatDuration } from '@lumi/shared';
import type { SlashCommand, CommandContext } from '../../types/Command.js';

/**
 * Ping command implementation
 */
const pingCommand: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('ping')
    .setDescription('Check the bot\'s latency and status')
    .setDMPermission(true),

  cooldown: 5, // 5 seconds
  guildOnly: false,

  async execute(context: CommandContext) {
    const { interaction, client } = context;
    
    // Calculate latencies
    const sent = Date.now();
    
    // Initial reply to measure round-trip time
    await interaction.reply({
      embeds: [createInfoEmbed('🏓 Pong!', 'Calculating latency...')],
      ephemeral: true,
    });
    
    const roundTripLatency = Date.now() - sent;
    const apiLatency = Math.round(client.client.ws.ping);
    
    // Get bot statistics
    const stats = client.getStats();
    
    // Create detailed response embed
    const embed = createSuccessEmbed('🏓 Pong!', 'Bot latency and status information')
      .addFields(
        {
          name: '📡 Round Trip',
          value: `${roundTripLatency}ms`,
          inline: true,
        },
        {
          name: '💓 WebSocket',
          value: `${apiLatency}ms`,
          inline: true,
        },
        {
          name: '⏱️ Uptime',
          value: formatDuration(stats.uptime),
          inline: true,
        },
        {
          name: '🏠 Servers',
          value: stats.guilds.toString(),
          inline: true,
        },
        {
          name: '👥 Users',
          value: stats.users.toString(),
          inline: true,
        },
        {
          name: '💾 Memory',
          value: `${Math.round(stats.memoryUsage.heapUsed / 1024 / 1024)}MB`,
          inline: true,
        }
      )
      .setTimestamp();

    // Determine status color based on latency
    if (roundTripLatency < 100) {
      embed.setColor('#57F287'); // Green - Excellent
    } else if (roundTripLatency < 200) {
      embed.setColor('#FEE75C'); // Yellow - Good
    } else {
      embed.setColor('#ED4245'); // Red - Poor
    }

    // Edit the initial reply with detailed information
    await interaction.editReply({ embeds: [embed] });
  },
};

export default pingCommand;
