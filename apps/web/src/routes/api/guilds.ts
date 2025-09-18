/**
 * Guild API routes
 */

import { Router } from 'express';
import { prisma } from '@lumi/config';
import { logger, validateData, guildIdSchema } from '@lumi/shared';
import { requireGuildAdmin, getUserGuilds } from '../../middleware/auth.js';
import type { DashboardUser } from '@lumi/shared';

const router = Router();

/**
 * Get user's guilds
 */
router.get('/', async (req, res: any) => {
  try {
    const user = req.user as DashboardUser;
    const guilds = await getUserGuilds(user);
    
    // Get bot data for these guilds
    const guildIds = guilds.map(g => g.id);
    const botGuilds = await prisma.guild.findMany({
      where: { id: { in: guildIds } },
      include: {
        settings: true,
        entitlement: true,
        _count: {
          select: {
            tickets: true,
            cases: true,
            members: true,
          },
        },
      },
    });

    const enrichedGuilds = guilds.map(guild => {
      const botGuild = botGuilds.find(bg => bg.id === guild.id);
      return {
        ...guild,
        botMember: !!botGuild,
        stats: botGuild?._count || { tickets: 0, cases: 0, members: 0 },
        plan: botGuild?.entitlement?.plan || 'FREE',
      };
    });

    res.success(enrichedGuilds);
  } catch (error) {
    logger.error('Get guilds API error', error as Error, { userId: (req.user as any)?.id });
    res.error('Failed to fetch guilds', 'FETCH_GUILDS_FAILED', 500);
  }
});

/**
 * Get specific guild
 */
router.get('/:guildId', requireGuildAdmin, async (req: any, res: any) => {
  try {
    const validation = validateData(guildIdSchema, req.params);
    if (!validation.success) {
      return res.error('Invalid guild ID', 'INVALID_GUILD_ID');
    }

    const { guildId } = validation.data;
    
    const guild = await prisma.guild.findUnique({
      where: { id: guildId },
      include: {
        settings: {
          include: {
            ticketCategories: true,
            autoModRules: true,
          },
        },
        entitlement: true,
        _count: {
          select: {
            tickets: { where: { status: 'OPEN' } },
            cases: { where: { active: true } },
            members: true,
          },
        },
      },
    });

    if (!guild) {
      return res.error('Guild not found', 'GUILD_NOT_FOUND', 404);
    }

    res.success(guild);
  } catch (error) {
    logger.error('Get guild API error', error as Error, {
      userId: (req.user as any)?.id,
      guildId: req.params.guildId,
    });
    res.error('Failed to fetch guild', 'FETCH_GUILD_FAILED', 500);
  }
});

/**
 * Get guild statistics
 */
router.get('/:guildId/stats', requireGuildAdmin, async (req: any, res: any) => {
  try {
    const validation = validateData(guildIdSchema, req.params);
    if (!validation.success) {
      return res.error('Invalid guild ID', 'INVALID_GUILD_ID');
    }

    const { guildId } = validation.data;
    
    // Get various statistics
    const [
      totalTickets,
      openTickets,
      closedTickets,
      totalCases,
      activeCases,
      totalMembers,
    ] = await Promise.all([
      prisma.ticket.count({ where: { guildId } }),
      prisma.ticket.count({ where: { guildId, status: 'OPEN' } }),
      prisma.ticket.count({ where: { guildId, status: 'CLOSED' } }),
      prisma.case.count({ where: { guildId } }),
      prisma.case.count({ where: { guildId, active: true } }),
      prisma.member.count({ where: { guildId } }),
    ]);

    // Get ticket statistics by category
    const ticketsByCategory = await prisma.ticket.groupBy({
      by: ['categoryId'],
      where: { guildId },
      _count: { id: true },
    });

    const categories = await prisma.ticketCategory.findMany({
      where: { guildId },
      select: { id: true, name: true },
    });

    const categoryStats = ticketsByCategory.map(stat => {
      const category = categories.find(c => c.id === stat.categoryId);
      return {
        categoryId: stat.categoryId,
        categoryName: category?.name || 'Unknown',
        count: stat._count.id,
      };
    });

    // Get recent activity (last 30 days)
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const recentTickets = await prisma.ticket.count({
      where: {
        guildId,
        createdAt: { gte: thirtyDaysAgo },
      },
    });

    const recentCases = await prisma.case.count({
      where: {
        guildId,
        createdAt: { gte: thirtyDaysAgo },
      },
    });

    const stats = {
      tickets: {
        total: totalTickets,
        open: openTickets,
        closed: closedTickets,
        recent: recentTickets,
        byCategory: categoryStats,
      },
      moderation: {
        totalCases,
        activeCases,
        recent: recentCases,
      },
      members: {
        total: totalMembers,
      },
    };

    res.success(stats);
  } catch (error) {
    logger.error('Get guild stats API error', error as Error, {
      userId: (req.user as any)?.id,
      guildId: req.params.guildId,
    });
    res.error('Failed to fetch guild statistics', 'FETCH_STATS_FAILED', 500);
  }
});

/**
 * Update guild settings
 */
router.patch('/:guildId', requireGuildAdmin, async (req: any, res: any) => {
  try {
    const validation = validateData(guildIdSchema, req.params);
    if (!validation.success) {
      return res.error('Invalid guild ID', 'INVALID_GUILD_ID');
    }

    const { guildId } = validation.data;
    const updateData = req.body;

    // Update guild record
    const guild = await prisma.guild.update({
      where: { id: guildId },
      data: {
        name: updateData.name,
        iconUrl: updateData.iconUrl,
      },
      include: {
        settings: true,
        entitlement: true,
      },
    });

    // Log the update
    await prisma.auditLog.create({
      data: {
        guildId,
        action: 'GUILD_UPDATED',
        actorId: (req.user as any).id,
        details: updateData,
      },
    });

    res.success(guild, 'Guild updated successfully');
  } catch (error) {
    logger.error('Update guild API error', error as Error, {
      userId: (req.user as any)?.id,
      guildId: req.params.guildId,
    });
    res.error('Failed to update guild', 'UPDATE_GUILD_FAILED', 500);
  }
});

export default router;
