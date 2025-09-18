/**
 * Ticket-related job processor
 */

import type { Job } from 'bullmq';
import { prisma } from '@lumi/config';
import { logger } from '@lumi/shared';
import { BaseProcessor } from './BaseProcessor.js';

/**
 * Process ticket-related background jobs
 */
export class TicketProcessor extends BaseProcessor {
  protected processorName = 'TicketProcessor';

  protected async handleJob(job: Job): Promise<unknown> {
    switch (job.name) {
      case 'createTicket':
        return this.handleCreateTicket(job);
      
      case 'closeTicket':
        return this.handleCloseTicket(job);
      
      case 'sendReminder':
        return this.handleTicketReminder(job);
      
      case 'updateTicketActivity':
        return this.handleUpdateTicketActivity(job);
      
      case 'processTicketFeedback':
        return this.handleProcessTicketFeedback(job);
      
      default:
        throw new Error(`Unknown ticket job: ${job.name}`);
    }
  }

  /**
   * Handle ticket creation background tasks
   */
  private async handleCreateTicket(job: Job): Promise<{ success: boolean; ticketId: string }> {
    const data = this.validateJobData<{
      ticketId: string;
      guildId: string;
      categoryId: string;
      creatorId: string;
      channelId: string;
      subject?: string;
    }>(job, ['ticketId', 'guildId', 'categoryId', 'creatorId', 'channelId']);

    await this.updateProgress(job, 25, 'Creating ticket record');

    // Create ticket in database
    const ticket = await prisma.ticket.create({
      data: {
        id: data.ticketId,
        guildId: data.guildId,
        categoryId: data.categoryId,
        creatorId: data.creatorId,
        channelId: data.channelId,
        subject: data.subject,
        number: await this.getNextTicketNumber(data.guildId),
        status: 'OPEN',
        priority: 'NORMAL',
      },
      include: {
        category: true,
        creator: true,
      },
    });

    await this.updateProgress(job, 50, 'Ticket record created');

    // Log audit event
    await prisma.auditLog.create({
      data: {
        guildId: data.guildId,
        action: 'TICKET_CREATED',
        actorId: data.creatorId,
        targetId: data.ticketId,
        details: {
          ticketNumber: ticket.number,
          category: ticket.category.name,
          channelId: data.channelId,
        },
      },
    });

    await this.updateProgress(job, 75, 'Audit log created');

    // TODO: Send notifications, create welcome message, etc.
    
    await this.updateProgress(job, 100, 'Ticket creation completed');

    return { success: true, ticketId: data.ticketId };
  }

  /**
   * Handle ticket closure background tasks
   */
  private async handleCloseTicket(job: Job): Promise<{ success: boolean; ticketId: string }> {
    const data = this.validateJobData<{
      ticketId: string;
      closerId: string;
      reason?: string;
    }>(job, ['ticketId', 'closerId']);

    await this.updateProgress(job, 25, 'Closing ticket');

    // Update ticket in database
    const ticket = await prisma.ticket.update({
      where: { id: data.ticketId },
      data: {
        status: 'CLOSED',
        closerId: data.closerId,
        closedAt: new Date(),
        closeReason: data.reason,
      },
      include: {
        guild: true,
        category: true,
        creator: true,
        closer: true,
      },
    });

    await this.updateProgress(job, 50, 'Ticket closed in database');

    // Log audit event
    await prisma.auditLog.create({
      data: {
        guildId: ticket.guildId,
        action: 'TICKET_CLOSED',
        actorId: data.closerId,
        targetId: data.ticketId,
        details: {
          ticketNumber: ticket.number,
          reason: data.reason,
          duration: ticket.closedAt!.getTime() - ticket.createdAt.getTime(),
        },
      },
    });

    await this.updateProgress(job, 75, 'Audit log created');

    // TODO: Generate transcript, send notifications, etc.
    
    await this.updateProgress(job, 100, 'Ticket closure completed');

    return { success: true, ticketId: data.ticketId };
  }

  /**
   * Handle ticket reminder notifications
   */
  private async handleTicketReminder(job: Job): Promise<{ success: boolean; remindersSent: number }> {
    const data = this.validateJobData<{
      type: 'inactivity' | 'feedback' | 'sla';
      guildId?: string;
      ticketId?: string;
    }>(job, ['type']);

    await this.updateProgress(job, 25, 'Finding tickets for reminders');

    let tickets;
    if (data.ticketId) {
      // Single ticket reminder
      tickets = await prisma.ticket.findMany({
        where: { id: data.ticketId },
        include: { creator: true, category: true },
      });
    } else {
      // Bulk reminders for guild or all tickets
      const whereClause: any = { status: 'OPEN' };
      if (data.guildId) {
        whereClause.guildId = data.guildId;
      }

      // Add time-based filters based on reminder type
      const now = new Date();
      if (data.type === 'inactivity') {
        // Tickets inactive for more than 24 hours
        whereClause.updatedAt = { lt: new Date(now.getTime() - 24 * 60 * 60 * 1000) };
      } else if (data.type === 'feedback') {
        // Closed tickets without feedback
        whereClause.status = 'CLOSED';
        whereClause.feedbackRequested = false;
        whereClause.closedAt = { 
          gte: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000),
          lt: new Date(now.getTime() - 24 * 60 * 60 * 1000),
        };
      }

      tickets = await prisma.ticket.findMany({
        where: whereClause,
        include: { creator: true, category: true },
        take: 50, // Limit batch size
      });
    }

    await this.updateProgress(job, 50, `Processing ${tickets.length} tickets`);

    let remindersSent = 0;
    for (const ticket of tickets) {
      try {
        // TODO: Send actual reminder notification
        logger.info('Sending ticket reminder', {
          ticketId: ticket.id,
          type: data.type,
          creatorId: ticket.creatorId,
        });

        remindersSent++;
      } catch (error) {
        logger.error('Failed to send ticket reminder', error as Error, {
          ticketId: ticket.id,
          type: data.type,
        });
      }
    }

    await this.updateProgress(job, 100, `Sent ${remindersSent} reminders`);

    return { success: true, remindersSent };
  }

  /**
   * Update ticket activity timestamp
   */
  private async handleUpdateTicketActivity(job: Job): Promise<{ success: boolean }> {
    const data = this.validateJobData<{
      ticketId: string;
      lastActivity?: Date;
    }>(job, ['ticketId']);

    await prisma.ticket.update({
      where: { id: data.ticketId },
      data: { updatedAt: data.lastActivity || new Date() },
    });

    return { success: true };
  }

  /**
   * Process ticket feedback
   */
  private async handleProcessTicketFeedback(job: Job): Promise<{ success: boolean }> {
    const data = this.validateJobData<{
      ticketId: string;
      rating: number;
      comment?: string;
      categories?: string[];
    }>(job, ['ticketId', 'rating']);

    await this.updateProgress(job, 50, 'Processing feedback');

    // Update ticket with feedback
    await prisma.ticket.update({
      where: { id: data.ticketId },
      data: {
        feedbackProvided: true,
        feedbackRating: data.rating,
        feedbackComment: data.comment,
      },
    });

    // TODO: Store detailed feedback analytics

    await this.updateProgress(job, 100, 'Feedback processed');

    return { success: true };
  }

  /**
   * Get next ticket number for guild
   */
  private async getNextTicketNumber(guildId: string): Promise<number> {
    const settings = await prisma.guildSettings.update({
      where: { guildId },
      data: {
        ticketCounterNext: { increment: 1 },
      },
      select: { ticketCounterNext: true },
    });

    return settings.ticketCounterNext - 1;
  }
}
