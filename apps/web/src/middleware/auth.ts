/**
 * Authentication middleware using Passport and Discord OAuth2
 */

import passport from 'passport';
import { Strategy as DiscordStrategy } from 'passport-discord';
import type { Application, Request, Response, NextFunction } from 'express';
import { env, prisma } from '@lumi/config';
import { logger } from '@lumi/shared';
import type { DashboardUser } from '@lumi/shared';

/**
 * Discord user profile from OAuth
 */
interface DiscordProfile {
  id: string;
  username: string;
  discriminator: string;
  avatar?: string;
  email?: string;
  accessToken: string;
  refreshToken: string;
}

/**
 * Setup Passport authentication
 */
export async function setupAuthentication(app: Application): Promise<void> {
  // Passport configuration
  passport.use(new DiscordStrategy({
    clientID: env.DISCORD_CLIENT_ID,
    clientSecret: env.DISCORD_CLIENT_SECRET,
    callbackURL: env.DISCORD_REDIRECT_URI,
    scope: ['identify', 'guilds'],
  }, async (accessToken: string, refreshToken: string, profile: any, done: any) => {
    try {
      const discordProfile: DiscordProfile = {
        id: profile.id,
        username: profile.username,
        discriminator: profile.discriminator,
        avatar: profile.avatar,
        email: profile.email,
        accessToken,
        refreshToken,
      };

      // Store/update user session in database
      await prisma.userSession.upsert({
        where: { userId: profile.id },
        update: {
          username: profile.username,
          avatar: profile.avatar,
          accessToken,
          refreshToken,
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
          lastActiveAt: new Date(),
        },
        create: {
          sessionId: generateSessionId(),
          userId: profile.id,
          username: profile.username,
          avatar: profile.avatar,
          accessToken,
          refreshToken,
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
          lastActiveAt: new Date(),
        },
      });

      return done(null, discordProfile);
    } catch (error) {
      logger.error('Discord OAuth error', error as Error);
      return done(error, null);
    }
  }));

  // Serialize user for session
  passport.serializeUser((user: any, done) => {
    done(null, user.id);
  });

  // Deserialize user from session
  passport.deserializeUser(async (id: string, done) => {
    try {
      const session = await prisma.userSession.findFirst({
        where: {
          userId: id,
          expiresAt: { gt: new Date() },
        },
      });

      if (!session) {
        return done(null, null);
      }

      // Update last active time
      await prisma.userSession.update({
        where: { id: session.id },
        data: { lastActiveAt: new Date() },
      });

      const user: DashboardUser = {
        id: session.userId,
        username: session.username || 'Unknown',
        discriminator: '0', // Discord removed discriminators
        avatar: session.avatar,
        guilds: [], // Will be populated when needed
      };

      done(null, user);
    } catch (error) {
      logger.error('Session deserialization error', error as Error);
      done(error, null);
    }
  });

  // Initialize Passport
  app.use(passport.initialize());
  app.use(passport.session());

  // Add user to all templates
  app.use((req: Request, res: Response, next: NextFunction) => {
    res.locals.user = req.user || null;
    next();
  });
}

/**
 * Middleware to require authentication
 */
export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  if (req.isAuthenticated()) {
    next();
  } else {
    // Store the original URL for redirect after login
    req.session.returnTo = req.originalUrl;
    res.redirect('/auth/login');
  }
}

/**
 * Middleware to require admin permission for a guild
 */
export function requireGuildAdmin(req: Request, res: Response, next: NextFunction): void {
  if (!req.isAuthenticated()) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  const guildId = req.params.guildId || req.query.guildId as string;
  if (!guildId) {
    return res.status(400).json({ error: 'Guild ID required' });
  }

  // Check if user has admin permissions for this guild
  checkGuildPermissions(req.user as DashboardUser, guildId)
    .then(hasPermission => {
      if (hasPermission) {
        next();
      } else {
        res.status(403).json({ error: 'Insufficient permissions' });
      }
    })
    .catch(error => {
      logger.error('Permission check failed', error as Error);
      res.status(500).json({ error: 'Internal server error' });
    });
}

/**
 * Get user's guilds from Discord API
 */
export async function getUserGuilds(user: DashboardUser): Promise<any[]> {
  try {
    const session = await prisma.userSession.findFirst({
      where: { userId: user.id },
    });

    if (!session) {
      throw new Error('No active session found');
    }

    const response = await fetch('https://discord.com/api/v10/users/@me/guilds', {
      headers: {
        'Authorization': `Bearer ${session.accessToken}`,
      },
    });

    if (!response.ok) {
      throw new Error(`Discord API error: ${response.status}`);
    }

    const guilds = await response.json();
    
    // Filter guilds where user has admin permissions
    return guilds.filter((guild: any) => 
      (parseInt(guild.permissions) & 0x8) === 0x8 || guild.owner
    );
  } catch (error) {
    logger.error('Failed to fetch user guilds', error as Error);
    return [];
  }
}

/**
 * Check if user has admin permissions for a guild
 */
async function checkGuildPermissions(user: DashboardUser, guildId: string): Promise<boolean> {
  try {
    const guilds = await getUserGuilds(user);
    return guilds.some(guild => guild.id === guildId);
  } catch (error) {
    logger.error('Failed to check guild permissions', error as Error);
    return false;
  }
}

/**
 * Generate secure session ID
 */
function generateSessionId(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Clean up expired sessions
 */
export async function cleanupExpiredSessions(): Promise<void> {
  try {
    const result = await prisma.userSession.deleteMany({
      where: {
        expiresAt: { lt: new Date() },
      },
    });

    if (result.count > 0) {
      logger.info('Cleaned up expired sessions', { count: result.count });
    }
  } catch (error) {
    logger.error('Failed to cleanup expired sessions', error as Error);
  }
}

// Schedule session cleanup every hour
setInterval(cleanupExpiredSessions, 60 * 60 * 1000);
