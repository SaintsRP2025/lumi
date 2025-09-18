# Manual Deployment Guide

If you prefer not to use Docker, here's how to deploy manually:

## Prerequisites

- Node.js 20 LTS
- PostgreSQL 15+
- Redis 7+
- pnpm (npm install -g pnpm)

## Step 1: Install Dependencies

```bash
cd Lumi
pnpm install
```

## Step 2: Setup Database

Start PostgreSQL and create database:
```sql
CREATE DATABASE lumi_bot;
CREATE USER lumi WITH ENCRYPTED PASSWORD 'your_password';
GRANT ALL PRIVILEGES ON DATABASE lumi_bot TO lumi;
```

## Step 3: Configure Environment

```bash
cp example.env .env
# Edit .env with your settings
```

## Step 4: Run Migrations

```bash
cd packages/config
pnpm prisma:migrate
pnpm prisma:seed
```

## Step 5: Build Applications

```bash
# Build all packages
pnpm --filter "@lumi/config" build
pnpm --filter "@lumi/shared" build
pnpm --filter "@lumi/bot" build
pnpm --filter "@lumi/web" build
pnpm --filter "@lumi/worker" build
```

## Step 6: Start Services

Start Redis:
```bash
redis-server
```

Start the bot (in separate terminals):
```bash
# Terminal 1 - Bot
cd apps/bot
pnpm start

# Terminal 2 - Web Dashboard  
cd apps/web
pnpm start

# Terminal 3 - Background Worker
cd apps/worker
pnpm start
```

## Step 7: Invite Bot to Server

Use this URL (replace YOUR_CLIENT_ID):
```
https://discord.com/api/oauth2/authorize?client_id=YOUR_CLIENT_ID&permissions=8&scope=bot%20applications.commands
```

## Production Considerations

1. **Use PM2 for process management**:
   ```bash
   npm install -g pm2
   pm2 start ecosystem.config.js
   ```

2. **Setup reverse proxy** (nginx/Apache) for the web dashboard

3. **Configure SSL certificates** for HTTPS

4. **Setup monitoring** with proper logging

5. **Configure backups** for PostgreSQL

6. **Use environment-specific configs** for different stages
