import { PrismaClient, PremiumPlan, EntitlementStatus } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Seed data for development and testing
 */
async function main() {
  console.log('🌱 Seeding database...');

  // Create a test guild
  const testGuild = await prisma.guild.upsert({
    where: { id: '123456789012345678' },
    update: {},
    create: {
      id: '123456789012345678',
      name: 'Test Server',
      ownerId: '987654321098765432',
      iconUrl: null,
    },
  });

  console.log('📁 Created test guild:', testGuild.name);

  // Create guild settings with default configuration
  const guildSettings = await prisma.guildSettings.upsert({
    where: { guildId: testGuild.id },
    update: {},
    create: {
      guildId: testGuild.id,
      prefix: '!',
      language: 'en',
      timezone: 'UTC',
      
      // Ticket configuration
      ticketEnabled: true,
      ticketCounterNext: 1,
      useClaimButton: true,
      useCloseButton: true,
      autoCloseOnLeave: false,
      enableFeedback: true,
      
      // Work hours
      useWorkHours: false,
      workHoursStart: '09:00',
      workHoursEnd: '17:00',
      workHoursDays: [1, 2, 3, 4, 5],
      
      // Moderation
      moderationEnabled: true,
      autoModEnabled: false,
      filterInvites: false,
      filterLinks: false,
      filterSpam: false,
      filterCaps: false,
      filterEmojis: false,
      
      // Colors
      primaryColor: '#5865F2',
      successColor: '#57F287',
      warningColor: '#FEE75C',
      errorColor: '#ED4245',
      
      // Branding
      footerText: 'Lumi Bot - Your Discord Companion',
      authorName: 'Lumi',
      
      // Messages
      welcomeMessage: 'Welcome to our server!',
      feedbackMessage: 'Thank you for your feedback!',
    },
  });

  console.log('Created guild settings for:', testGuild.name);

  // Create default ticket categories
  const categories = [
    {
      name: 'General Support',
      description: 'General help and support questions',
      emoji: '🎫',
      prefix: 'general',
      position: 0,
    },
    {
      name: 'Technical Issues',
      description: 'Technical problems and bug reports',
      emoji: '🐛',
      prefix: 'tech',
      position: 1,
    },
    {
      name: 'Billing & Payments',
      description: 'Questions about billing and payments',
      emoji: '💳',
      prefix: 'billing',
      position: 2,
    },
    {
      name: 'Feature Requests',
      description: 'Suggestions for new features',
      emoji: '💡',
      prefix: 'feature',
      position: 3,
    },
  ];

  for (const category of categories) {
    await prisma.ticketCategory.upsert({
      where: {
        guildId_name: {
          guildId: testGuild.id,
          name: category.name,
        },
      },
      update: {},
      create: {
        guildId: testGuild.id,
        ...category,
        welcomeMessage: 'Thank you for creating a ticket! Our team will assist you shortly.',
        enableFeedback: true,
        sendOpenDm: false,
        sendCloseDm: false,
        supportRoleIds: [],
        enabled: true,
      },
    });
  }

  console.log('Created ticket categories');

  // Create a test member
  const testMember = await prisma.member.upsert({
    where: {
      userId_guildId: {
        userId: '987654321098765432',
        guildId: testGuild.id,
      },
    },
    update: {},
    create: {
      userId: '987654321098765432',
      guildId: testGuild.id,
      username: 'TestUser',
      displayName: 'Test User',
      nickname: null,
      joinedAt: new Date(),
      warns: 0,
      xp: BigInt(1500),
      level: 3,
      lastXpGain: new Date(),
    },
  });

  console.log('👤 Created test member:', testMember.username);

  // Create a premium entitlement for testing
  await prisma.entitlement.upsert({
    where: { guildId: testGuild.id },
    update: {},
    create: {
      guildId: testGuild.id,
      plan: PremiumPlan.PRO,
      status: EntitlementStatus.ACTIVE,
      startedAt: new Date(),
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
      features: {
        customBranding: true,
        advancedAutoMod: true,
        prioritySupport: false,
      },
      limits: {
        ticketsPerMonth: 500,
        categoriesMax: 15,
        autoModRules: 10,
        transcriptRetention: 90,
      },
    },
  });

  console.log('💎 Created premium entitlement');

  // Create some sample automod rules
  const automodRules = [
    {
      name: 'Block Discord Invites',
      description: 'Automatically delete messages containing Discord invites',
      triggerType: 'INVITE' as const,
      triggerConfig: {
        patterns: ['discord.gg/', 'discord.com/invite/', 'discordapp.com/invite/'],
        whitelist: [],
      },
      actionType: 'DELETE' as const,
      actionConfig: {
        deleteMessage: true,
        warnUser: true,
        logAction: true,
      },
    },
    {
      name: 'Spam Protection',
      description: 'Detect and moderate spam messages',
      triggerType: 'SPAM' as const,
      triggerConfig: {
        messageThreshold: 5,
        timeWindow: 5000, // 5 seconds
        duplicateThreshold: 3,
      },
      actionType: 'TIMEOUT' as const,
      actionConfig: {
        duration: 300000, // 5 minutes
        deleteMessages: true,
        logAction: true,
      },
    },
  ];

  for (const rule of automodRules) {
    await prisma.autoModRule.create({
      data: {
        guildId: testGuild.id,
        ...rule,
        enabled: true,
        exemptRoleIds: [],
        exemptChannelIds: [],
        triggerCount: 0,
      },
    });
  }

  console.log('Created automod rules');

  // Create an API key for testing
  await prisma.apiKey.create({
    data: {
      name: 'Development Key',
      keyHash: '$2b$10$K8aKWZ9QNj6GjKxB0qS7Ku.VzMBh1yFYhF8/0xH4pY6sSz7LJmS1y', // hash of 'test-key-123'
      scopes: ['guilds:read', 'tickets:write', 'moderation:write'],
      guildIds: [testGuild.id],
      enabled: true,
      createdBy: testMember.userId,
    },
  });

  console.log('Created API key');

  console.log('Database seeded successfully!');
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error('Seeding failed:', e);
    await prisma.$disconnect();
    process.exit(1);
  });
