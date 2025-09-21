# Portainer Manual Upload Setup

This guide explains how to deploy Lumi Bot using Portainer with manually uploaded files.

## 📁 File Structure

When uploading to Portainer, your `/lumi` directory should contain:

```
/lumi/
├── .env                          # Environment configuration
├── package.json                  # Root package.json
├── pnpm-lock.yaml               # Lock file
├── pnpm-workspace.yaml          # Workspace config
├── docker-compose.portainer.yml # Portainer-specific compose
├── packages/
│   ├── config/
│   │   ├── package.json
│   │   ├── dist/                # Built TypeScript
│   │   └── src/
│   └── shared/
│       ├── package.json
│       ├── dist/                # Built TypeScript
│       ├── prisma/
│       │   ├── schema.prisma
│       │   └── seed.ts
│       └── src/
├── apps/
│   ├── bot/
│   │   ├── package.json
│   │   ├── dist/                # Built TypeScript
│   │   └── src/
│   ├── web/
│   │   ├── package.json
│   │   ├── dist/                # Built TypeScript
│   │   ├── views/               # EJS templates
│   │   ├── public/              # Static assets
│   │   └── src/
│   └── worker/
│       ├── package.json
│       ├── dist/                # Built TypeScript
│       └── src/
├── uploads/                     # Runtime directory
├── transcripts/                 # Runtime directory
└── fonts/                       # Runtime directory
```

## 🚀 Quick Setup Steps

### 1. Build the Project Locally

Before uploading, build the TypeScript code:

```bash
# Install dependencies
pnpm install

# Generate Prisma client
pnpm prisma:generate

# Build all applications
pnpm build
```

### 2. Prepare Files for Upload

Create a deployment package:

```bash
# Create deployment directory
mkdir lumi-deploy
cd lumi-deploy

# Copy built files
cp -r ../Lumi/packages ./
cp -r ../Lumi/apps ./
cp ../Lumi/package.json ./
cp ../Lumi/pnpm-lock.yaml ./
cp ../Lumi/pnpm-workspace.yaml ./
cp ../Lumi/docker-compose.portainer.yml ./

# Copy environment file
cp ../Lumi/example.env ./.env
# Edit .env with your actual values

# Create runtime directories
mkdir -p uploads transcripts fonts

# Remove source files (keep only dist/)
find . -name "src" -type d -exec rm -rf {} + 2>/dev/null || true
find . -name "*.ts" -not -path "*/dist/*" -delete 2>/dev/null || true
find . -name "node_modules" -type d -exec rm -rf {} + 2>/dev/null || true
```

### 3. Configure Environment

Edit `.env` with your production values:

```bash
# Discord Configuration
DISCORD_TOKEN=your_bot_token_here
DISCORD_CLIENT_ID=your_client_id_here
DISCORD_CLIENT_SECRET=your_client_secret_here
DISCORD_REDIRECT_URI=https://lumi.luminoushost.net/auth/discord/callback

# Database (will be created by compose)
DATABASE_URL=postgresql://postgres:postgres@postgres:5432/lumi_bot
DIRECT_URL=postgresql://postgres:postgres@postgres:5432/lumi_bot

# Redis (will be created by compose)
REDIS_URL=redis://redis:6379

# Web Configuration
WEB_PORT=3229
WEB_HOST=0.0.0.0
SESSION_SECRET=your-very-secure-session-secret-64-chars-minimum
API_SECRET=your-api-secret-64-chars-minimum
CSRF_SECRET=your-csrf-secret-64-chars-minimum

# Application Settings
NODE_ENV=production
LOG_LEVEL=info

# Workers
WORKER_CONCURRENCY=5

# Features
ENABLE_PREMIUM=true
ENABLE_METRICS=true
ENABLE_SHARDING=false
```

### 4. Upload to Portainer

#### Method A: Volume Upload
1. In Portainer, go to **Volumes**
2. Create a new volume named `lumi_app`
3. Upload your `lumi-deploy` contents to this volume

#### Method B: Direct Host Mount
1. Upload files to your host server at `/var/lib/docker/volumes/lumi_app/_data/`
2. Set proper permissions: `chown -R 1000:1000 /var/lib/docker/volumes/lumi_app/_data/`

### 5. Deploy Stack

1. In Portainer, go to **Stacks**
2. Create a new stack named `lumi-bot`
3. Copy the contents of `docker-compose.portainer.yml`
4. Deploy the stack

## 🔧 Portainer-Specific Compose

The `docker-compose.portainer.yml` file is optimized for Portainer deployment:

### Key Differences:
- Uses volume mounts instead of build context
- Installs dependencies at runtime
- Includes system dependencies for Canvas/Puppeteer
- Uses external volumes for persistence
- Longer health check start periods for installation

### Environment Variables:
All environment variables are read from `/lumi/.env` in the volume.

### Dependencies:
Dependencies are installed at container startup using `pnpm install --frozen-lockfile --prod`.

## 📋 Deployment Checklist

- [ ] Project built locally (`pnpm build`)
- [ ] Files uploaded to Portainer volume
- [ ] `.env` configured with production values
- [ ] Discord bot permissions updated
- [ ] OAuth2 redirect URI updated
- [ ] Stack deployed in Portainer
- [ ] All services healthy (check Portainer logs)
- [ ] Database migrations run
- [ ] Web dashboard accessible

## 🔍 Troubleshooting

### Common Issues:

**1. Container fails to start:**
```bash
# Check logs in Portainer
# Usually dependency installation issues
```

**2. Database connection errors:**
```bash
# Verify DATABASE_URL in .env
# Check if postgres service is healthy
```

**3. File permission errors:**
```bash
# On host system:
chown -R 1000:1000 /var/lib/docker/volumes/lumi_app/_data/
chmod -R 755 /var/lib/docker/volumes/lumi_app/_data/
```

**4. Bot not responding:**
```bash
# Check Discord token in .env
# Verify bot has proper permissions
# Check bot service logs
```

### Health Checks:

Access in Portainer or via host:
- **Web Dashboard**: `https://lumi.luminoushost.net`
- **Health Check**: `https://lumi.luminoushost.net/health`
- **Metrics**: `https://lumi.luminoushost.net/metrics`

### Database Setup:

After deployment, initialize the database:

```bash
# Connect to web container in Portainer terminal
cd /lumi
npx prisma migrate deploy
npx prisma db seed
```

## 🔄 Updates

To update the bot:

1. **Build new version locally**
2. **Stop the stack in Portainer**
3. **Replace files in the volume**
4. **Start the stack again**

Or create a simple update script:

```bash
#!/bin/bash
# update.sh
docker-compose -f docker-compose.portainer.yml down
# Replace files
docker-compose -f docker-compose.portainer.yml up -d
```

## 📊 Monitoring

Monitor your deployment:
- Use Portainer's built-in container stats
- Check service logs for errors
- Monitor resource usage
- Set up alerts for container failures

## 🔒 Security Notes

- Keep `.env` file secure
- Use strong session secrets
- Update Discord bot permissions as needed
- Monitor logs for suspicious activity
- Regular security updates

This setup is optimized for Portainer's manual upload workflow while maintaining all the bot's functionality.
