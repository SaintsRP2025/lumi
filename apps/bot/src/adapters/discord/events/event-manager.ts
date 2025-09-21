import { Client } from 'discord.js';
import { readdirSync } from 'fs';
import { join } from 'path';
import { createLogger } from '../../../infra/logger';
import type { QueueManager } from '../../../infra/queue-manager';
import type { CacheManager } from '../../../infra/cache-manager';

const logger = createLogger('event-manager');

export class EventManager {
  constructor(
    private client: Client,
    private queueManager: QueueManager,
    private cacheManager: CacheManager
  ) {}

  async loadEvents(): Promise<void> {
    try {
      const eventsPath = join(__dirname, '../../../events');
      const eventFiles = readdirSync(eventsPath)
        .filter(file => file.endsWith('.ts') || file.endsWith('.js'));

      let loadedCount = 0;

      for (const file of eventFiles) {
        try {
          const filePath = join(eventsPath, file);
          const eventModule = await import(filePath);
          const event = eventModule.default || eventModule;

          if (this.isValidEvent(event)) {
            const execute = (...args: any[]) => {
              try {
                return event.execute(...args, {
                  queueManager: this.queueManager,
                  cacheManager: this.cacheManager,
                });
              } catch (error) {
                logger.error({ error, event: event.name }, 'Event execution failed');
              }
            };

            if (event.once) {
              this.client.once(event.name, execute);
            } else {
              this.client.on(event.name, execute);
            }

            loadedCount++;
            logger.debug({ name: event.name, once: event.once }, 'Loaded event');
          } else {
            logger.warn({ file: filePath }, 'Invalid event file');
          }
        } catch (error) {
          logger.error({ error, file }, 'Failed to load event');
        }
      }

      logger.info({ count: loadedCount }, '🎭 Events loaded successfully');
    } catch (error) {
      logger.error({ error }, '❌ Failed to load events');
      throw error;
    }
  }

  private isValidEvent(event: any): boolean {
    return (
      event &&
      typeof event === 'object' &&
      typeof event.name === 'string' &&
      typeof event.execute === 'function'
    );
  }
}
