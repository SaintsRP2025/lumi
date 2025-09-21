import { Client, Collection } from 'discord.js';
import { readdirSync } from 'fs';
import { join } from 'path';
import { createLogger } from '../../../infra/logger';
import type { Command } from '../../../domain/commands/types';

const logger = createLogger('command-manager');

export class CommandManager {
  constructor(
    private client: Client,
    private commands: Collection<string, Command>
  ) {}

  async loadCommands(): Promise<void> {
    try {
      const commandsPath = join(__dirname, '../../../commands');
      const commandFolders = readdirSync(commandsPath, { withFileTypes: true })
        .filter(dirent => dirent.isDirectory())
        .map(dirent => dirent.name);

      let loadedCount = 0;

      for (const folder of commandFolders) {
        const folderPath = join(commandsPath, folder);
        const commandFiles = readdirSync(folderPath)
          .filter(file => file.endsWith('.ts') || file.endsWith('.js'));

        for (const file of commandFiles) {
          try {
            const filePath = join(folderPath, file);
            const commandModule = await import(filePath);
            const command = commandModule.default || commandModule;

            if (this.isValidCommand(command)) {
              this.commands.set(command.data.name, command);
              loadedCount++;
              logger.debug({ name: command.data.name, category: folder }, 'Loaded command');
            } else {
              logger.warn({ file: filePath }, 'Invalid command file');
            }
          } catch (error) {
            logger.error({ error, file }, 'Failed to load command');
          }
        }
      }

      logger.info({ count: loadedCount }, '📝 Commands loaded successfully');
    } catch (error) {
      logger.error({ error }, '❌ Failed to load commands');
      throw error;
    }
  }

  private isValidCommand(command: any): command is Command {
    return (
      command &&
      typeof command === 'object' &&
      command.data &&
      typeof command.execute === 'function' &&
      typeof command.category === 'string'
    );
  }

  getCommand(name: string): Command | undefined {
    return this.commands.get(name);
  }

  getAllCommands(): Collection<string, Command> {
    return this.commands;
  }
}
