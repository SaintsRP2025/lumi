/**
 * Authentication routes
 */

import { Router } from 'express';
import passport from 'passport';
import { logger } from '@lumi/shared';

const router = Router();

/**
 * Login page
 */
router.get('/login', (req, res) => {
  if (req.isAuthenticated()) {
    return res.redirect('/dashboard');
  }
  
  res.render('auth/login', {
    title: 'Login - Lumi Bot',
    error: req.query.error,
  });
});

/**
 * Initiate Discord OAuth
 */
router.get('/discord', passport.authenticate('discord'));

/**
 * Discord OAuth callback
 */
router.get('/discord/callback', 
  passport.authenticate('discord', { 
    failureRedirect: '/auth/login?error=oauth_failed' 
  }),
  (req, res) => {
    // Log successful login
    logger.info('User logged in', { userId: (req.user as any)?.id });
    
    // Redirect to original URL or dashboard
    const returnTo = req.session.returnTo || '/dashboard';
    delete req.session.returnTo;
    
    res.redirect(returnTo);
  }
);

/**
 * Logout
 */
router.post('/logout', (req, res) => {
  const userId = req.user ? (req.user as any).id : 'unknown';
  
  req.logout((err) => {
    if (err) {
      logger.error('Logout error', err);
      return res.status(500).json({ error: 'Logout failed' });
    }
    
    logger.info('User logged out', { userId });
    
    // Destroy session
    req.session.destroy((destroyErr) => {
      if (destroyErr) {
        logger.error('Session destroy error', destroyErr);
      }
      
      res.clearCookie('lumi.sid');
      
      if (req.xhr || req.headers.accept?.includes('application/json')) {
        res.json({ success: true });
      } else {
        res.redirect('/');
      }
    });
  });
});

/**
 * Check authentication status
 */
router.get('/status', (req, res) => {
  res.json({
    authenticated: req.isAuthenticated(),
    user: req.isAuthenticated() ? {
      id: (req.user as any).id,
      username: (req.user as any).username,
      avatar: (req.user as any).avatar,
    } : null,
  });
});

export default router;
