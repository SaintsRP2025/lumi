/**
 * Interaction create event handler
 */

import { logger } from '@lumi/shared';
import type { EventHandler } from '../types/Event.js';

/**
 * Handle interaction create events
 */
const interactionCreateEvent: EventHandler<'interactionCreate'> = {
  name: 'interactionCreate',
  
  async execute(client, interaction) {
    try {
      if (interaction.isCommand()) {
        // Handle slash commands
        const commandManager = (client as any).commandManager;
        if (commandManager) {
          await commandManager.handleCommand(interaction);
        }
      } else if (interaction.isAutocomplete()) {
        // Handle autocomplete
        const commandManager = (client as any).commandManager;
        if (commandManager) {
          await commandManager.handleAutocomplete(interaction);
        }
      } else if (interaction.isButton()) {
        // Handle button interactions
        await handleButtonInteraction(client, interaction);
      } else if (interaction.isStringSelectMenu()) {
        // Handle select menu interactions
        await handleSelectMenuInteraction(client, interaction);
      } else if (interaction.isModalSubmit()) {
        // Handle modal submissions
        await handleModalSubmit(client, interaction);
      }
    } catch (error) {
      logger.error('Failed to handle interaction', error as Error, {
        type: interaction.type,
        user: interaction.user.id,
        guild: interaction.guildId,
      });
    }
  },
};

/**
 * Handle button interactions
 */
async function handleButtonInteraction(client: any, interaction: any): Promise<void> {
  const customId = interaction.customId;
  
  // Route to appropriate handler based on custom ID
  if (customId.startsWith('ticket_')) {
    // Handle ticket-related buttons
    await handleTicketButton(client, interaction);
  } else if (customId.startsWith('moderation_')) {
    // Handle moderation-related buttons
    await handleModerationButton(client, interaction);
  } else {
    logger.warn('Unknown button interaction', { customId });
  }
}

/**
 * Handle select menu interactions
 */
async function handleSelectMenuInteraction(client: any, interaction: any): Promise<void> {
  const customId = interaction.customId;
  
  // Route to appropriate handler based on custom ID
  if (customId.startsWith('ticket_category')) {
    // Handle ticket category selection
    await handleTicketCategorySelect(client, interaction);
  } else {
    logger.warn('Unknown select menu interaction', { customId });
  }
}

/**
 * Handle modal submissions
 */
async function handleModalSubmit(client: any, interaction: any): Promise<void> {
  const customId = interaction.customId;
  
  // Route to appropriate handler based on custom ID
  if (customId.startsWith('ticket_')) {
    // Handle ticket-related modals
    await handleTicketModal(client, interaction);
  } else if (customId.startsWith('feedback_')) {
    // Handle feedback modals
    await handleFeedbackModal(client, interaction);
  } else {
    logger.warn('Unknown modal submission', { customId });
  }
}

// Placeholder handlers - to be implemented in dedicated services
async function handleTicketButton(client: any, interaction: any): Promise<void> {
  await interaction.reply({ content: 'Ticket button handling not yet implemented!', ephemeral: true });
}

async function handleModerationButton(client: any, interaction: any): Promise<void> {
  await interaction.reply({ content: 'Moderation button handling not yet implemented!', ephemeral: true });
}

async function handleTicketCategorySelect(client: any, interaction: any): Promise<void> {
  await interaction.reply({ content: 'Ticket category selection not yet implemented!', ephemeral: true });
}

async function handleTicketModal(client: any, interaction: any): Promise<void> {
  await interaction.reply({ content: 'Ticket modal handling not yet implemented!', ephemeral: true });
}

async function handleFeedbackModal(client: any, interaction: any): Promise<void> {
  await interaction.reply({ content: 'Feedback modal handling not yet implemented!', ephemeral: true });
}

export default interactionCreateEvent;
