/**
 * Event management and handling
 */

import { readdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { logger } from '@lumi/shared';
import type { BotClient } from '../client/BotClient.js';
import type { EventHandler } from '../types/Event.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/**
 * Manages bot events and their handlers
 */
export class EventManager {
  private client: BotClient;

  constructor(client: BotClient) {
    this.client = client;
  }

  /**
   * Load all events from the events directory
   */
  async loadEvents(): Promise<void> {
    try {
      const eventsPath = join(__dirname, '..', 'events');
      const eventFiles = readdirSync(eventsPath)
        .filter(file => file.endsWith('.js') || file.endsWith('.ts'));

      let loadedCount = 0;

      for (const file of eventFiles) {
        try {
          const filePath = join(eventsPath, file);
          const { default: event } = await import(filePath);

          if (this.isValidEvent(event)) {
            if (event.once) {
              this.client.client.once(event.name, (...args) => 
                this.handleEvent(event, ...args)
              );
            } else {
              this.client.client.on(event.name, (...args) => 
                this.handleEvent(event, ...args)
              );
            }

            loadedCount++;
            logger.debug('Loaded event', { 
              name: event.name, 
              once: event.once || false 
            });
          } else {
            logger.warn('Invalid event structure', { file: filePath });
          }
        } catch (error) {
          logger.error('Failed to load event', error as Error, { file });
        }
      }

      logger.info(`📡 Loaded ${loadedCount} events`);
    } catch (error) {
      logger.error('Failed to load events', error as Error);
      throw error;
    }
  }

  /**
   * Handle event execution with error handling
   */
  private async handleEvent(event: EventHandler, ...args: unknown[]): Promise<void> {
    try {
      await event.execute(this.client, ...args as any);
    } catch (error) {
      logger.error('Event execution failed', error as Error, {
        event: event.name,
        args: args.length,
      });
    }
  }

  /**
   * Validate event structure
   */
  private isValidEvent(event: unknown): event is EventHandler {
    return (
      typeof event === 'object' &&
      event !== null &&
      'name' in event &&
      'execute' in event &&
      typeof (event as EventHandler).execute === 'function'
    );
  }
}
