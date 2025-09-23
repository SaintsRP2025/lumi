import { PrismaClient, PremiumTier } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Create premium plans
  const freePlan = await prisma.plan.upsert({
    where: { tier: PremiumTier.FREE },
    update: {},
    create: {
      name: 'Free',
      tier: PremiumTier.FREE,
      description: 'Basic features for small communities',
      monthlyPrice: 0,
      yearlyPrice: 0,
      maxTickets: 10,
      maxTicketCategories: 3,
      maxModerationLogs: 100,
      maxCustomCommands: 0,
      features: [
        'basic_tickets',
        'basic_moderation',
      ],
      active: true,
      sortOrder: 0,
    },
  });

  const proPlan = await prisma.plan.upsert({
    where: { tier: PremiumTier.PRO },
    update: {},
    create: {
      name: 'Pro',
      tier: PremiumTier.PRO,
      description: 'Advanced features for growing communities',
      monthlyPrice: 999, // $9.99
      yearlyPrice: 9999, // $99.99
      maxTickets: 100,
      maxTicketCategories: 10,
      maxModerationLogs: 1000,
      maxCustomCommands: 20,
      features: [
        'basic_tickets',
        'basic_moderation',
        'advanced_tickets',
        'transcript_pdf',
        'custom_embeds',
        'automod',
        'leveling_system',
        'invite_tracking',
        'reaction_roles',
      ],
      active: true,
      sortOrder: 1,
    },
  });

  const enterprisePlan = await prisma.plan.upsert({
    where: { tier: PremiumTier.ENTERPRISE },
    update: {},
    create: {
      name: 'Enterprise',
      tier: PremiumTier.ENTERPRISE,
      description: 'Unlimited features for large communities',
      monthlyPrice: 2999, // $29.99
      yearlyPrice: 29999, // $299.99
      maxTickets: null,
      maxTicketCategories: null,
      maxModerationLogs: null,
      maxCustomCommands: null,
      features: [
        'basic_tickets',
        'basic_moderation',
        'advanced_tickets',
        'transcript_pdf',
        'custom_embeds',
        'automod',
        'leveling_system',
        'invite_tracking',
        'reaction_roles',
        'custom_commands',
        'advanced_analytics',
        'priority_support',
        'white_label',
      ],
      active: true,
      sortOrder: 2,
    },
  });

  // Create a demo API key
  await prisma.apiKey.upsert({
    where: { key: 'demo-api-key-12345' },
    update: {},
    create: {
      name: 'Demo API Key',
      key: 'demo-api-key-12345',
      scopes: ['read:guilds', 'write:tickets'],
      active: true,
      expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), // 1 year
    },
  });

  console.log('✅ Database seeded successfully!');
  console.log('📊 Created plans:');
  console.log(`  - ${freePlan.name} (${freePlan.tier})`);
  console.log(`  - ${proPlan.name} (${proPlan.tier})`);
  console.log(`  - ${enterprisePlan.name} (${enterprisePlan.tier})`);
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
