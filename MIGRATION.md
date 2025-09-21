# Migration Guide: SolarisBot to Lumi

This guide helps you migrate from your existing SolarisBot to the new Lumi Discord Bot.

## 🚨 Important Notes

- **Backup your data** before starting migration
- **Test in development** before migrating production
- **Plan for downtime** during the migration process
- **Review breaking changes** listed below

## 📋 Pre-Migration Checklist

- [ ] Export current bot data (tickets, settings, users)
- [ ] Note current Discord permissions and roles
- [ ] Document custom configurations
- [ ] Set up Lumi development environment
- [ ] Test Lumi with sample data
- [ ] Plan migration timeline
- [ ] Inform server administrators

## 🏗️ Architecture Changes

### Old Structure (SolarisBot)
```
SolarisBot/
├── src/
│   ├── commands/
│   ├── config/
│   ├── dashboard/
│   ├── database/ (MongoDB/MySQL)
│   ├── events/
│   ├── models/
│   └── utils/
```

### New Structure (Lumi)
```
Lumi/
├── packages/
│   ├── config/     # Environment & validation
│   └── shared/     # Types, utilities, Prisma
├── apps/
│   ├── bot/        # Discord bot (TypeScript)
│   ├── web/        # Dashboard (Express + EJS)
│   └── worker/     # Background jobs (BullMQ)
```

## 📊 Database Migration

### Schema Mapping

| SolarisBot (MongoDB/MySQL) | Lumi (PostgreSQL) | Notes |
|---------------------------|-------------------|-------|
| `guild_settings` | `Guild` + `GuildSettings` | Split into two tables |
| `tickets` | `Ticket` + `TicketMessage` | Enhanced with message tracking |
| `user_levels` | `Member` | Consolidated member data |
| `feedback` | `Ticket.feedbackRating` | Integrated into tickets |
| `moderation_cases` | `ModerationCase` | Enhanced case management |
| N/A | `Entitlement` + `Plan` | New premium system |
| N/A | `Job` | New background job system |

### Data Export Script

Create this script to export your SolarisBot data:

```javascript
// export-solaris-data.js
const fs = require('fs');

// For MongoDB
const { MongoClient } = require('mongodb');

// For MySQL
const mysql = require('mysql2/promise');

async function exportSolarisData() {
  const exportData = {
    guilds: [],
    tickets: [],
    members: [],
    moderationCases: [],
    exportedAt: new Date(),
  };

  if (process.env.DATABASE_TYPE === 'mongodb') {
    await exportFromMongoDB(exportData);
  } else {
    await exportFromMySQL(exportData);
  }

  fs.writeFileSync('solaris-export.json', JSON.stringify(exportData, null, 2));
  console.log('Export completed: solaris-export.json');
}

async function exportFromMongoDB(exportData) {
  const client = new MongoClient(process.env.MONGODB_URI);
  await client.connect();
  const db = client.db();

  // Export guild settings
  const guildSettings = await db.collection('guildsettings').find({}).toArray();
  exportData.guilds = guildSettings.map(guild => ({
    id: guild.guildId,
    name: guild.guildName || 'Unknown',
    settings: {
      prefix: guild.prefix,
      ticketCategories: guild.ticketCategories || [],
      ticketLogChannelId: guild.ticketLogChannelId,
      enableLeveling: guild.enable_level_system,
      // Map other settings...
    }
  }));

  // Export tickets
  const tickets = await db.collection('tickets').find({}).toArray();
  exportData.tickets = tickets.map(ticket => ({
    ticketId: ticket.ticket_id,
    guildId: ticket.guild_id,
    channelId: ticket.channel_id,
    userId: ticket.user_id,
    category: ticket.category,
    status: mapTicketStatus(ticket.status),
    createdAt: ticket.created_at,
    closedAt: ticket.closed_at,
  }));

  await client.close();
}

async function exportFromMySQL(exportData) {
  const connection = await mysql.createConnection({
    host: process.env.MYSQL_HOST,
    user: process.env.MYSQL_USER,
    password: process.env.MYSQL_PASSWORD,
    database: process.env.MYSQL_DATABASE,
  });

  // Export guild settings
  const [guildRows] = await connection.execute('SELECT * FROM guild_settings');
  exportData.guilds = guildRows.map(guild => ({
    id: guild.guild_id,
    name: guild.guild_name || 'Unknown',
    settings: {
      prefix: guild.prefix,
      ticketCategories: JSON.parse(guild.ticket_categories || '[]'),
      ticketLogChannelId: guild.ticket_log_channel_id,
      enableLeveling: guild.enable_level_system,
      // Map other settings...
    }
  }));

  // Export tickets
  const [ticketRows] = await connection.execute('SELECT * FROM tickets');
  exportData.tickets = ticketRows.map(ticket => ({
    ticketId: ticket.ticket_id,
    guildId: ticket.guild_id,
    channelId: ticket.channel_id,
    userId: ticket.user_id,
    category: ticket.category,
    status: mapTicketStatus(ticket.status),
    createdAt: ticket.created_at,
    closedAt: ticket.closed_at,
  }));

  await connection.end();
}

function mapTicketStatus(oldStatus) {
  const statusMap = {
    'open': 'OPEN',
    'closed': 'CLOSED',
    'claimed': 'CLAIMED',
    'pending_close': 'PENDING_CLOSE',
  };
  return statusMap[oldStatus] || 'OPEN';
}

exportSolarisData().catch(console.error);
```

Run the export:
```bash
node export-solaris-data.js
```

### Data Import Script

Create this script to import data into Lumi:

```typescript
// import-to-lumi.ts
import { PrismaClient } from '@prisma/client';
import fs from 'fs';

const prisma = new PrismaClient();

async function importSolarisData() {
  const exportData = JSON.parse(fs.readFileSync('solaris-export.json', 'utf8'));

  console.log('Starting import to Lumi...');

  // Import guilds
  for (const guild of exportData.guilds) {
    await prisma.guild.upsert({
      where: { id: guild.id },
      update: {},
      create: {
        id: guild.id,
        name: guild.name,
        ownerId: guild.settings.ownerId || 'unknown',
        settings: {
          create: {
            prefix: guild.settings.prefix || '!',
            ticketCategories: guild.settings.ticketCategories,
            ticketLogChannelId: guild.settings.ticketLogChannelId,
            enableLeveling: guild.settings.enableLeveling || true,
            // Map other settings...
          }
        }
      }
    });
  }

  // Import tickets (closed tickets only for history)
  for (const ticket of exportData.tickets.filter(t => t.status === 'CLOSED')) {
    await prisma.ticket.create({
      data: {
        ticketId: ticket.ticketId,
        guildId: ticket.guildId,
        channelId: ticket.channelId,
        userId: ticket.userId,
        category: ticket.category,
        status: ticket.status,
        createdAt: ticket.createdAt,
        closedAt: ticket.closedAt,
      }
    });
  }

  console.log('Import completed!');
}

importSolarisData()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
```

Run the import:
```bash
cd Lumi
npx tsx import-to-lumi.ts
```

## ⚙️ Configuration Migration

### Environment Variables

| SolarisBot | Lumi | Notes |
|------------|------|-------|
| `DISCORD_TOKEN` | `DISCORD_TOKEN` | Same |
| `DISCORD_CLIENT_ID` | `DISCORD_CLIENT_ID` | Same |
| `DISCORD_CLIENT_SECRET` | `DISCORD_CLIENT_SECRET` | Same |
| `MONGODB_URI` / `MYSQL_*` | `DATABASE_URL` | Now PostgreSQL |
| `PORT` | `WEB_PORT` | Web server port |
| `SESSION_SECRET` | `SESSION_SECRET` | Same |
| N/A | `REDIS_URL` | New requirement |
| N/A | `API_SECRET` | New requirement |

### Bot Permissions

Lumi requires these additional permissions:
- `Use Slash Commands` (for modern commands)
- `Create Public Threads` (for ticket threads)
- `Manage Threads` (for ticket management)

Update your bot's permissions in the Discord Developer Portal.

### Dashboard URLs

Update your Discord OAuth2 redirect URLs:
- Old: `http://localhost:3000/auth/discord/callback`
- New: `https://yourdomain.com/auth/discord/callback`

## 🔄 Step-by-Step Migration

### Phase 1: Preparation (1-2 days)
1. Set up Lumi development environment
2. Export SolarisBot data
3. Test import process
4. Configure Lumi settings to match SolarisBot

### Phase 2: Parallel Testing (3-5 days)
1. Run Lumi alongside SolarisBot
2. Test all features with real data
3. Train staff on new dashboard
4. Verify all integrations work

### Phase 3: Migration (Maintenance window)
1. Announce maintenance to users
2. Disable SolarisBot
3. Final data export from SolarisBot
4. Import to Lumi
5. Start Lumi services
6. Verify everything works
7. Update bot permissions if needed

### Phase 4: Post-Migration (1-2 days)
1. Monitor for issues
2. Update documentation
3. Train remaining staff
4. Clean up old bot

## 🚨 Breaking Changes

### Commands
- **All commands are now slash commands** (no prefix commands)
- **Command names may have changed:**
  - `/ticket` replaces `!ticket`
  - `/level` replaces `!level`
  - `/purge` replaces `!purge`

### Features
- **Leveling system**: XP calculation may differ
- **Ticket system**: New category format
- **Premium system**: Completely new, requires setup

### Data
- **Old open tickets**: Need manual closure or recreation
- **User XP**: May need recalculation
- **Custom settings**: Need manual reconfiguration

## 🔧 Manual Configuration Steps

### 1. Ticket Categories
Old format (SolarisBot):
```json
{
  "name": "General Support",
  "prefix": "support",
  "color": "#3498db"
}
```

New format (Lumi):
```json
{
  "id": "general-support",
  "name": "General Support",
  "emoji": "🎫",
  "description": "General help and support",
  "color": "#3498db",
  "supportRoleIds": ["role_id_1", "role_id_2"],
  "welcomeMessage": "Thank you for creating a ticket!"
}
```

### 2. Premium Plans
Set up premium plans in the database:
```sql
-- This is handled by the seed script, but you can customize
UPDATE "Plan" SET active = true WHERE tier = 'PRO';
```

### 3. Role Mappings
Update role IDs in guild settings:
- Admin roles
- Moderator roles  
- Support roles

## ⚠️ Common Issues & Solutions

### 1. Command Not Found
**Problem**: Slash commands not appearing
**Solution**: 
- Verify bot has `applications.commands` scope
- Check `TEST_GUILD_ID` for development
- Wait up to 1 hour for global commands

### 2. Permission Errors
**Problem**: Bot can't create channels/manage roles
**Solution**:
- Update bot permissions in Discord
- Check role hierarchy
- Verify channel permissions

### 3. Database Connection
**Problem**: Migration fails with database errors
**Solution**:
- Check connection strings
- Verify database exists
- Run migrations: `pnpm prisma:migrate`

### 4. Missing Data
**Problem**: Some data didn't migrate
**Solution**:
- Check export script completeness
- Verify data format compatibility
- Manual data entry for critical items

## 📞 Support During Migration

### Before Migration
- Test in development server
- Document current configuration
- Plan rollback strategy

### During Migration
- Have technical team available
- Monitor logs continuously
- Keep users informed

### After Migration
- Monitor for 48-72 hours
- Collect user feedback
- Address issues promptly

## 🎯 Success Criteria

- [ ] All guilds have settings migrated
- [ ] Historical tickets are preserved
- [ ] User levels/XP are intact
- [ ] Dashboard is accessible
- [ ] All commands work
- [ ] No critical errors in logs
- [ ] Staff can manage tickets
- [ ] Premium features work (if applicable)

## 📋 Rollback Plan

If migration fails:

1. **Stop Lumi services**
2. **Restart SolarisBot**
3. **Restore from backup** if needed
4. **Investigate issues**
5. **Plan retry** with fixes

## 🔄 Testing Checklist

- [ ] Create ticket
- [ ] Claim/unclaim ticket
- [ ] Close ticket
- [ ] Generate transcript
- [ ] Dashboard login
- [ ] Guild settings
- [ ] Moderation commands
- [ ] Level commands
- [ ] Premium features

## 📈 Post-Migration Monitoring

Monitor these metrics for 1-2 weeks:
- Command success rate
- Ticket creation rate
- Error frequency
- User satisfaction
- Performance metrics

## 🎉 Migration Complete!

Once migration is successful:
1. Archive old SolarisBot
2. Update documentation
3. Celebrate! 🎊

Your server now has a modern, scalable Discord bot with enhanced features and better performance.
