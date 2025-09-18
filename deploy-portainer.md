# Deploying Lumi to Portainer

This guide covers different methods to deploy Lumi Bot to Portainer.

## Method 1: Manual Upload (Quickest)

### Step 1: Prepare Files
1. Create a ZIP of the entire `Lumi` folder
2. Exclude `node_modules` and `.env` files from the ZIP

### Step 2: Upload to Server
```bash
# Option A: Upload via Portainer file manager
# 1. Go to Portainer -> Volumes
# 2. Create a new volume for your app
# 3. Browse volume and upload ZIP
# 4. Extract ZIP in the volume

# Option B: Upload via SCP
scp -r Lumi/ user@your-server:/opt/lumi/

# Option C: Upload via SFTP
sftp user@your-server
put -r Lumi/ /opt/lumi/
```

### Step 3: Deploy in Portainer
1. **Go to Portainer -> Stacks**
2. **Create a new stack** named "lumi-bot"
3. **Upload the docker-compose.yml** or copy-paste its contents
4. **Set environment variables** in Portainer:
   ```
   DISCORD_TOKEN=your_bot_token
   DISCORD_CLIENT_ID=your_client_id
   DISCORD_CLIENT_SECRET=your_client_secret
   SESSION_SECRET=your_secure_session_secret
   DB_PASSWORD=secure_database_password
   ```
5. **Deploy the stack**

## Method 2: GitHub Repository (Recommended)

### Step 1: Create GitHub Repository
```bash
cd Lumi
git init
git add .
git commit -m "Initial commit: Lumi Bot v1.0"
git branch -M main
git remote add origin https://github.com/yourusername/lumi-bot.git
git push -u origin main
```

### Step 2: Deploy from GitHub in Portainer
1. **Go to Portainer -> Stacks**
2. **Create new stack** -> **Repository**
3. **Repository settings:**
   - Repository URL: `https://github.com/yourusername/lumi-bot`
   - Reference: `refs/heads/main`
   - Compose path: `docker-compose.yml`
4. **Environment variables:** Same as Method 1
5. **Deploy**

### Step 3: Automatic Updates (Optional)
Set up a webhook for automatic deployment on git push:
1. **Go to stack settings** -> **Webhooks**
2. **Copy webhook URL**
3. **Add to GitHub repository** -> Settings -> Webhooks

## Method 3: Local Docker Build + Registry

### Step 1: Build Images Locally
```bash
cd Lumi

# Build all images
docker build -f docker/Dockerfile.bot -t lumi/bot:latest .
docker build -f docker/Dockerfile.web -t lumi/web:latest .
docker build -f docker/Dockerfile.worker -t lumi/worker:latest .

# Tag for your registry
docker tag lumi/bot:latest your-registry.com/lumi/bot:latest
docker tag lumi/web:latest your-registry.com/lumi/web:latest
docker tag lumi/worker:latest your-registry.com/lumi/worker:latest

# Push to registry
docker push your-registry.com/lumi/bot:latest
docker push your-registry.com/lumi/web:latest
docker push your-registry.com/lumi/worker:latest
```

### Step 2: Modified docker-compose.yml for Registry
```yaml
services:
  bot:
    image: your-registry.com/lumi/bot:latest
    # ... rest of config

  web:
    image: your-registry.com/lumi/web:latest
    # ... rest of config

  worker:
    image: your-registry.com/lumi/worker:latest
    # ... rest of config
```

## Portainer Environment Variables

Set these in Portainer stack deployment:

### Required Variables
```env
DISCORD_TOKEN=your_bot_token_here
DISCORD_CLIENT_ID=your_client_id_here
DISCORD_CLIENT_SECRET=your_client_secret_here
DISCORD_REDIRECT_URI=https://yourdomain.com/auth/discord/callback
SESSION_SECRET=your_32_character_secure_random_string
DB_PASSWORD=your_secure_database_password
```

### Optional Variables
```env
LOG_LEVEL=info
WORKER_CONCURRENCY=5
CORS_ORIGIN=https://yourdomain.com
NODE_ENV=production
```

## Post-Deployment Steps

1. **Check stack health** in Portainer
2. **View logs** for each service
3. **Access dashboard** at `http://your-server:3000`
4. **Invite bot** to Discord server using:
   ```
   https://discord.com/api/oauth2/authorize?client_id=YOUR_CLIENT_ID&permissions=8&scope=bot%20applications.commands
   ```

## Updating the Deployment

### For GitHub method:
```bash
git add .
git commit -m "Update bot"
git push
# Webhook will auto-deploy (if configured)
```

### For manual method:
1. Upload new files
2. Go to Portainer -> Stacks -> Your Stack
3. Click "Pull and redeploy"

## Troubleshooting

### Common Issues:
1. **Port conflicts**: Change ports in docker-compose.yml
2. **Permission errors**: Check file ownership and Docker permissions
3. **Database connection**: Ensure PostgreSQL is fully started before other services
4. **Environment variables**: Double-check all required variables are set

### Useful Commands:
```bash
# View logs
docker-compose logs -f bot
docker-compose logs -f web

# Restart services
docker-compose restart bot

# Check database
docker-compose exec postgres psql -U lumi -d lumi_bot
```
