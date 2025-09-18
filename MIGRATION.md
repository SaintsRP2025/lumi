# Migration Guide: SolarisBot to Lumi

This guide helps you migrate from your existing SolarisBot installation to the new Lumi bot.

## 🔄 Migration Overview

Lumi is a complete rewrite of SolarisBot with significant improvements:

- **TypeScript** instead of JavaScript
- **PostgreSQL** instead of MongoDB/MySQL
- **Modern architecture** with better separation of concerns
- **Enhanced features** and performance
- **Better scalability** and maintainability

## ⚠️ Breaking Changes

### Database Changes

- **Database Engine**: PostgreSQL (was MongoDB/MySQL)
- **Schema Structure**: Completely redesigned for better normalization
- **Data Types**: Updated to use proper PostgreSQL types

### Configuration Changes

| SolarisBot | Lumi | Notes |
|------------|------|-------|
| `MONGODB_URI` / `MYSQL_*` | `DATABASE_URL` | Now PostgreSQL connection string |
| `DATABASE_TYPE` | *Removed* | Always PostgreSQL |
| `PORT` | `WEB_PORT` | More specific naming |
| `DISCORD_CLIENT_ID` | `DISCORD_CLIENT_ID` | ✅ Same |
| `DISCORD_CLIENT_SECRET` | `DISCORD_CLIENT_SECRET` | ✅ Same |
| `DISCORD_TOKEN` | `DISCORD_TOKEN` | ✅ Same |
| `DISCORD_REDIRECT_URI` | `DISCORD_REDIRECT_URI` | ✅ Same |
| `SESSION_SECRET` | `SESSION_SECRET` | ✅ Same |

### API Changes

| SolarisBot Endpoint | Lumi Endpoint | Changes |
|-------------------|---------------|---------|
| `/api/guilds` | `/api/guilds` | ✅ Compatible |
| `/api/tickets` | `/api/tickets` | Enhanced with new fields |
| `/api/settings` | `/api/settings` | Restructured schema |
| `/dashboard` | `/dashboard` | Improved UI/UX |

### Command Changes

- All commands are now **slash commands only**
- No more prefix commands
- Improved parameter validation
- Better error handling

## 📊 Data Migration

### 1. Export SolarisBot Data

First, export your existing data from SolarisBot:

#### For MongoDB:
```bash
# Export guilds and settings
mongodump --uri="$MONGODB_URI" --collection=guildsettings --out=./export

# Export tickets
mongodump --uri="$MONGODB_URI" --collection=tickets --out=./export

# Export feedback (if applicable)
mongodump --uri="$MONGODB_URI" --collection=feedbacks --out=./export
```

#### For MySQL:
```bash
# Export all relevant tables
mysqldump -h hostname -u username -p database_name \
  guild_settings tickets feedback_responses > solaris_export.sql
```

### 2. Transform Data Format

Use the provided migration script to transform your data:

```bash
# Install migration tool
npm install -g @lumi/migrate

# Run migration
lumi-migrate --source=./export --target=postgresql --output=./lumi_data.sql
```

Or manually transform using the mapping below:

#### Guild Settings Mapping

```typescript
// SolarisBot → Lumi mapping
{
  // Basic settings
  guildId: guildId,                    // ✅ Direct mapping
  prefix: prefix || "!",               // ✅ Direct mapping
  
  // Ticket settings
  ticketCategories: ticketCategories,  // ⚠️ Structure changed
  ticketLogChannelId: ticketLogChannelId,
  ticketParentCategoryId: ticketCategoryId, // Renamed
  
  // Work hours
  useWorkHours: useWorkHours,
  workHoursStart: workHours?.start,    // ⚠️ Flattened structure
  workHoursEnd: workHours?.end,
  workHoursDays: [1,2,3,4,5],         // ⚠️ New format
  
  // Colors
  primaryColor: primaryColor || "#5865F2",
  successColor: successColor || "#57F287",
  warningColor: warningColor || "#FEE75C",
  errorColor: errorColor || "#ED4245",
  
  // Messages
  welcomeMessage: welcomeMessage,
  closeConfirmationMessage: closeConfirmationMessage,
  feedbackMessage: feedbackMessage,
  
  // Roles (array format preserved)
  adminRoleIds: adminRoleIds || [],
  moderatorRoleIds: supportRoleIds || [], // Renamed
  supportRoleIds: supportRoleIds || [],
}
```

#### Ticket Categories Mapping

```typescript
// SolarisBot → Lumi
{
  name: name,                          // ✅ Direct mapping
  description: description,            // ✅ Direct mapping
  emoji: emoji,                        // ✅ Direct mapping
  prefix: prefix,                      // ✅ Direct mapping
  
  // Channel settings
  categoryChannelId: discordCategory,  // Renamed
  logChannelId: transcriptChannel,     // Renamed
  
  // Behavior
  welcomeMessage: welcomeMessage,      // ✅ Direct mapping
  enableFeedback: enableFeedback,      // ✅ Direct mapping
  sendOpenDm: sendOpenDM,             // Renamed
  sendCloseDm: sendCloseDM,           // Renamed
  
  // New fields with defaults
  position: 0,                         // ⚠️ New field
  enabled: true,                       // ⚠️ New field
  supportRoleIds: [],                  // ⚠️ New field
}
```

#### Tickets Mapping

```typescript
// SolarisBot → Lumi
{
  id: ticketId,                        // ✅ Direct mapping
  number: extractNumberFromId(ticketId), // ⚠️ Parse from old ID
  guildId: guildId,                    // ✅ Direct mapping
  channelId: channelId,                // ✅ Direct mapping
  categoryId: category,                // ⚠️ Map to new category ID
  creatorId: creatorId,                // ✅ Direct mapping
  
  // Status mapping
  status: mapStatus(status),           // ⚠️ Enum values changed
  priority: "NORMAL",                  // ⚠️ New field, default value
  
  // Timestamps
  createdAt: openedAt,                 // Renamed
  closedAt: closedAt,                  // ✅ Direct mapping
  
  // Assignment
  claimerId: claimedBy,               // Renamed
  claimedAt: claimedAt,               // ✅ Direct mapping
  closerId: closerId,                 // ✅ Direct mapping
  
  // Feedback
  feedbackProvided: feedbackProvided,  // ✅ Direct mapping
  feedbackRequested: feedbackRequested, // ✅ Direct mapping
  feedbackRating: extractRating(feedback), // ⚠️ Parse from feedback
  feedbackComment: extractComment(feedback), // ⚠️ Parse from feedback
  
  // New fields
  subject: null,                       // ⚠️ New field
  tags: [],                           // ⚠️ New field
  closeReason: null,                  // ⚠️ New field
}
```

### 3. Import Data to Lumi

```bash
# Set up Lumi database
pnpm prisma:migrate

# Import transformed data
psql $DATABASE_URL < lumi_data.sql

# Verify data
pnpm prisma:studio
```

## 🔧 Configuration Migration

### 1. Update Environment Variables

Create a new `.env` file for Lumi:

```bash
# Copy the template
cp example.env .env

# Migrate your old values
# MONGODB_URI → DATABASE_URL (PostgreSQL format)
# Add new required variables
```

### 2. Update Bot Permissions

Lumi requires these Discord permissions:
- `Manage Channels`
- `Manage Messages`
- `Manage Roles`
- `Send Messages`
- `Use Slash Commands`
- `Moderate Members`

Update your bot's permissions in the Discord Developer Portal.

### 3. Deploy New Slash Commands

```bash
# Deploy commands globally
pnpm deploy-commands

# Or deploy to specific guild for testing
pnpm deploy-commands GUILD_ID
```

## 🚀 Deployment Migration

### Option 1: Side-by-Side Migration

1. **Keep SolarisBot running** during migration
2. **Deploy Lumi** with a different bot token
3. **Test thoroughly** in a staging environment
4. **Switch bot tokens** when ready
5. **Update invite links** to use new bot

### Option 2: Direct Replacement

1. **Stop SolarisBot**
2. **Backup all data**
3. **Deploy Lumi** with same bot token
4. **Import migrated data**
5. **Test functionality**

### Recommended Approach: Side-by-Side

```bash
# 1. Create new Discord application for testing
# 2. Deploy Lumi with test bot token
# 3. Add test bot to a single server
# 4. Verify all functionality works
# 5. Migrate data from production
# 6. Switch to production bot token
```

## ✅ Verification Checklist

After migration, verify these features work:

### Bot Functionality
- [ ] Bot responds to slash commands
- [ ] Ticket creation works
- [ ] Ticket closing works
- [ ] Moderation commands work
- [ ] Dashboard access works

### Data Integrity
- [ ] All guilds migrated correctly
- [ ] Ticket categories preserved
- [ ] Historical tickets accessible
- [ ] User data maintained
- [ ] Settings preserved

### Web Dashboard
- [ ] Discord OAuth login works
- [ ] Guild selection works
- [ ] Settings page loads
- [ ] Ticket overview displays
- [ ] Statistics are accurate

## 🔄 Rollback Plan

If migration fails, you can rollback:

1. **Stop Lumi services**
2. **Restore SolarisBot** from backup
3. **Switch bot token** back to SolarisBot
4. **Verify functionality**

Keep SolarisBot backup until you're confident in the migration.

## 🆘 Common Issues

### Database Connection Issues
```bash
# Check PostgreSQL connection
psql $DATABASE_URL -c "SELECT 1;"

# Verify migrations ran
pnpm prisma:studio
```

### Missing Commands
```bash
# Redeploy slash commands
pnpm deploy-commands

# Check bot permissions in Discord
```

### Data Migration Issues
```bash
# Check data transformation logs
cat migration.log

# Verify foreign key constraints
psql $DATABASE_URL -c "SELECT * FROM information_schema.table_constraints WHERE constraint_type = 'FOREIGN KEY';"
```

## 📞 Support

If you encounter issues during migration:

1. **Check logs** for error details
2. **Review documentation** for configuration
3. **Test in staging** before production
4. **Contact support** if problems persist

Migration support available at: support@yourdomain.com
