/**
 * Event type definitions
 */

import type { ClientEvents } from 'discord.js';
import type { BotClient } from '../client/BotClient.js';

/**
 * Event handler interface
 */
export interface EventHandler<K extends keyof ClientEvents = keyof ClientEvents> {
  name: K;
  once?: boolean;
  execute(client: BotClient, ...args: ClientEvents[K]): Promise<void> | void;
}

/**
 * Custom event data
 */
export interface CustomEventData {
  guildId?: string;
  userId?: string;
  channelId?: string;
  timestamp: Date;
  data?: Record<string, unknown>;
}

/**
 * Event context for handlers
 */
export interface EventContext {
  client: BotClient;
  guildId?: string;
  userId?: string;
  timestamp: Date;
}

/**
 * Event types for internal use
 */
export enum InternalEventType {
  TICKET_CREATED = 'ticketCreated',
  TICKET_CLOSED = 'ticketClosed',
  TICKET_CLAIMED = 'ticketClaimed',
  TICKET_UNCLAIMED = 'ticketUnclaimed',
  
  MODERATION_ACTION = 'moderationAction',
  AUTOMOD_TRIGGERED = 'automodTriggered',
  
  PREMIUM_ACTIVATED = 'premiumActivated',
  PREMIUM_EXPIRED = 'premiumExpired',
  
  GUILD_CONFIGURED = 'guildConfigured',
  SETTINGS_UPDATED = 'settingsUpdated',
}

/**
 * Event emitter interface for internal events
 */
export interface InternalEventEmitter {
  emit<T = unknown>(event: InternalEventType, data: T): boolean;
  on<T = unknown>(event: InternalEventType, listener: (data: T) => void): this;
  once<T = unknown>(event: InternalEventType, listener: (data: T) => void): this;
  off<T = unknown>(event: InternalEventType, listener: (data: T) => void): this;
}
