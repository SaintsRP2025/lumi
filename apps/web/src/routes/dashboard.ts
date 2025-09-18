/**
 * Dashboard routes
 */

import { Router } from 'express';
import { prisma } from '@lumi/config';
import { logger } from '@lumi/shared';
import { requireAuth, getUserGuilds } from '../middleware/auth.js';
import type { DashboardUser } from '@lumi/shared';

const router = Router();

/**
 * Home page (public)
 */
router.get('/', (req, res) => {
  if (req.isAuthenticated()) {
    return res.redirect('/dashboard');
  }
  
  res.render('index', {
    title: 'Lumi Bot - Discord Management Made Easy',
    user: null,
  });
});

/**
 * Dashboard home (requires auth)
 */
router.get('/dashboard', requireAuth, async (req, res) => {
  try {
    const user = req.user as DashboardUser;
    const guilds = await getUserGuilds(user);
    
    // Get bot-enabled guilds
    const guildIds = guilds.map(g => g.id);
    const botGuilds = await prisma.guild.findMany({
      where: { id: { in: guildIds } },
      include: {
        settings: true,
        _count: {
          select: {
            tickets: true,
            cases: true,
          },
        },
      },
    });

    // Combine Discord guild data with bot data
    const dashboardGuilds = guilds.map(discordGuild => {
      const botGuild = botGuilds.find(bg => bg.id === discordGuild.id);
      return {
        ...discordGuild,
        botMember: !!botGuild,
        stats: botGuild?._count || { tickets: 0, cases: 0 },
        settings: botGuild?.settings,
      };
    });

    res.render('dashboard/index', {
      title: 'Dashboard - Lumi Bot',
      guilds: dashboardGuilds,
      stats: {
        totalGuilds: dashboardGuilds.length,
        botGuilds: botGuilds.length,
        totalTickets: botGuilds.reduce((sum, g) => sum + g._count.tickets, 0),
        totalCases: botGuilds.reduce((sum, g) => sum + g._count.cases, 0),
      },
    });
  } catch (error) {
    logger.error('Dashboard error', error as Error, { userId: (req.user as any)?.id });
    res.status(500).render('error', {
      title: 'Dashboard Error',
      error: {
        status: 500,
        message: 'Failed to load dashboard',
      },
    });
  }
});

/**
 * Guild management
 */
router.get('/guild/:guildId', requireAuth, async (req, res) => {
  try {
    const { guildId } = req.params;
    const user = req.user as DashboardUser;
    
    // Check if user has access to this guild
    const guilds = await getUserGuilds(user);
    const guild = guilds.find(g => g.id === guildId);
    
    if (!guild) {
      return res.status(403).render('error', {
        title: 'Access Denied',
        error: {
          status: 403,
          message: 'You do not have permission to manage this server.',
        },
      });
    }

    // Get guild data from database
    const guildData = await prisma.guild.findUnique({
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
            tickets: true,
            cases: true,
            members: true,
          },
        },
      },
    });

    if (!guildData) {
      return res.status(404).render('error', {
        title: 'Server Not Found',
        error: {
          status: 404,
          message: 'This server has not been set up with Lumi Bot yet.',
        },
      });
    }

    res.render('dashboard/guild', {
      title: `${guild.name} - Dashboard`,
      guild: {
        ...guild,
        ...guildData,
        stats: guildData._count,
      },
    });
  } catch (error) {
    logger.error('Guild dashboard error', error as Error, { 
      userId: (req.user as any)?.id,
      guildId: req.params.guildId,
    });
    res.status(500).render('error', {
      title: 'Guild Dashboard Error',
      error: {
        status: 500,
        message: 'Failed to load guild dashboard',
      },
    });
  }
});

/**
 * Guild settings
 */
router.get('/guild/:guildId/settings', requireAuth, async (req, res) => {
  try {
    const { guildId } = req.params;
    const user = req.user as DashboardUser;
    
    // Check permissions
    const guilds = await getUserGuilds(user);
    const guild = guilds.find(g => g.id === guildId);
    
    if (!guild) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const settings = await prisma.guildSettings.findUnique({
      where: { guildId },
      include: {
        ticketCategories: true,
        autoModRules: true,
      },
    });

    if (!settings) {
      return res.status(404).json({ error: 'Settings not found' });
    }

    res.render('dashboard/settings', {
      title: `${guild.name} - Settings`,
      guild,
      settings,
    });
  } catch (error) {
    logger.error('Settings page error', error as Error, {
      userId: (req.user as any)?.id,
      guildId: req.params.guildId,
    });
    res.status(500).render('error', {
      title: 'Settings Error',
      error: {
        status: 500,
        message: 'Failed to load settings',
      },
    });
  }
});

/**
 * Tickets overview
 */
router.get('/guild/:guildId/tickets', requireAuth, async (req, res) => {
  try {
    const { guildId } = req.params;
    const user = req.user as DashboardUser;
    const page = parseInt(req.query.page as string) || 1;
    const limit = 20;
    const offset = (page - 1) * limit;
    
    // Check permissions
    const guilds = await getUserGuilds(user);
    const guild = guilds.find(g => g.id === guildId);
    
    if (!guild) {
      return res.status(403).render('error', {
        title: 'Access Denied',
        error: {
          status: 403,
          message: 'You do not have permission to view tickets for this server.',
        },
      });
    }

    // Get tickets with pagination
    const [tickets, totalTickets] = await Promise.all([
      prisma.ticket.findMany({
        where: { guildId },
        include: {
          category: true,
          creator: true,
          claimer: true,
          closer: true,
          _count: { select: { messages: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: offset,
        take: limit,
      }),
      prisma.ticket.count({ where: { guildId } }),
    ]);

    const totalPages = Math.ceil(totalTickets / limit);

    res.render('dashboard/tickets', {
      title: `${guild.name} - Tickets`,
      guild,
      tickets,
      pagination: {
        currentPage: page,
        totalPages,
        totalTickets,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
    });
  } catch (error) {
    logger.error('Tickets page error', error as Error, {
      userId: (req.user as any)?.id,
      guildId: req.params.guildId,
    });
    res.status(500).render('error', {
      title: 'Tickets Error',
      error: {
        status: 500,
        message: 'Failed to load tickets',
      },
    });
  }
});

export default router;
