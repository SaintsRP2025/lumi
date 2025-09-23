# Deployment Guide

This guide covers deploying Lumi Discord Bot in various environments.

## 🐳 Docker Deployment (Recommended)

### Prerequisites

- Docker 20.10+
- Docker Compose 2.0+
- 2GB+ RAM
- 20GB+ disk space

### Quick Deploy

1. **Clone the repository:**
   ```bash
   git clone <repository>
   cd Lumi
   ```

2. **Configure environment:**
   ```bash
   cp example.env .env
   ```

3. **Edit `.env` with your values:**
   ```bash
   # Discord Configuration
   DISCORD_TOKEN=your_bot_token
   DISCORD_CLIENT_ID=your_client_id
   DISCORD_CLIENT_SECRET=your_client_secret
   DISCORD_REDIRECT_URI=https://yourdomain.com/auth/discord/callback

   # Database (PostgreSQL will be created automatically)
   DATABASE_URL=postgresql://postgres:postgres@postgres:5432/lumi_bot
   DIRECT_URL=postgresql://postgres:postgres@postgres:5432/lumi_bot

   # Redis (Redis will be created automatically)
   REDIS_URL=redis://redis:6379

   # Web Configuration
   WEB_PORT=3000
   SESSION_SECRET=your-very-secure-session-secret-change-this
   API_SECRET=your-api-secret-change-this

   # Production settings
   NODE_ENV=production
   LOG_LEVEL=info
   ```

4. **Deploy:**
   ```bash
   docker-compose up -d
   ```

5. **Initialize database:**
   ```bash
   # Run migrations
   docker-compose exec web pnpm prisma:migrate

   # Seed initial data
   docker-compose exec web pnpm prisma:seed
   ```

### Service Health

Check service status:
```bash
docker-compose ps
docker-compose logs -f bot
docker-compose logs -f web
docker-compose logs -f worker
```

Access services:
- Web Dashboard: http://localhost:3000
- Health Check: http://localhost:3000/health
- Metrics: http://localhost:3000/metrics

## 🏢 Production Deployment

### Reverse Proxy Setup (Nginx)

```nginx
server {
    listen 80;
    server_name lumi.luminoushost.net;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name lumi.luminoushost.net;

    ssl_certificate /path/to/your/fullchain.pem;
    ssl_certificate_key /path/to/your/privkey.pem;

    # Security headers
    add_header X-Frame-Options DENY;
    add_header X-Content-Type-Options nosniff;
    add_header X-XSS-Protection "1; mode=block";
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains";

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        
        # Increase timeout for long operations
        proxy_read_timeout 300s;
        proxy_connect_timeout 75s;
    }
}
```

### SSL Certificate (Let's Encrypt)

```bash
# Install certbot
sudo apt install certbot python3-certbot-nginx

# Obtain certificate
sudo certbot --nginx -d lumi.luminoushost.net

# Auto-renewal
sudo crontab -e
0 12 * * * /usr/bin/certbot renew --quiet
```

### Environment Variables for Production

```bash
# Discord Configuration
DISCORD_REDIRECT_URI=https://lumi.luminoushost.net/auth/discord/callback
CORS_ORIGIN=https://lumi.luminoushost.net

# Database (use external PostgreSQL for production)
DATABASE_URL=postgresql://username:password@db-host:5432/lumi_bot
DIRECT_URL=postgresql://username:password@db-host:5432/lumi_bot

# Redis (use external Redis for production)
REDIS_URL=redis://redis-host:6379

# Security
NODE_ENV=production
SESSION_SECRET=your-very-secure-64-character-session-secret-here
API_SECRET=your-very-secure-64-character-api-secret-here
CSRF_SECRET=your-very-secure-64-character-csrf-secret-here

# Premium (if using Stripe)
STRIPE_SECRET_KEY=sk_live_your_stripe_secret_key
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret
```

## ☁️ Cloud Deployment

### Docker Compose on VPS

1. **Server Requirements:**
   - Ubuntu 20.04+ or similar
   - 2GB+ RAM
   - 20GB+ SSD
   - Docker and Docker Compose installed

2. **Deploy:**
   ```bash
   # Clone repository
   git clone <repository> /opt/lumi
   cd /opt/lumi

   # Configure environment
   cp example.env .env
   # Edit .env with your values

   # Start services
   docker-compose up -d

   # Initialize database
   docker-compose exec web pnpm prisma:deploy
   docker-compose exec web pnpm prisma:seed
   ```

3. **Set up auto-start:**
   ```bash
   # Create systemd service
   sudo nano /etc/systemd/system/lumi-bot.service
   ```

   ```ini
   [Unit]
   Description=Lumi Discord Bot
   Requires=docker.service
   After=docker.service

   [Service]
   Type=oneshot
   RemainAfterExit=yes
   WorkingDirectory=/opt/lumi
   ExecStart=/usr/bin/docker-compose up -d
   ExecStop=/usr/bin/docker-compose down
   TimeoutStartSec=0

   [Install]
   WantedBy=multi-user.target
   ```

   ```bash
   sudo systemctl enable lumi-bot
   sudo systemctl start lumi-bot
   ```

### Managed Cloud Services

#### Database Options

**PostgreSQL:**
- AWS RDS PostgreSQL
- Google Cloud SQL
- DigitalOcean Managed Databases
- Supabase

**Redis:**
- AWS ElastiCache
- Google Cloud Memorystore
- DigitalOcean Managed Redis
- Redis Cloud

#### Container Hosting

**AWS ECS:**
```yaml
# task-definition.json
{
  "family": "lumi-bot",
  "networkMode": "awsvpc",
  "requiresCompatibilities": ["FARGATE"],
  "cpu": "512",
  "memory": "1024",
  "executionRoleArn": "arn:aws:iam::account:role/ecsTaskExecutionRole",
  "containerDefinitions": [
    {
      "name": "bot",
      "image": "your-registry/lumi-bot:latest",
      "essential": true,
      "environment": [
        {"name": "NODE_ENV", "value": "production"}
      ],
      "secrets": [
        {"name": "DISCORD_TOKEN", "valueFrom": "arn:aws:secretsmanager:region:account:secret:discord-token"}
      ]
    }
  ]
}
```

**Google Cloud Run:**
```yaml
apiVersion: serving.knative.dev/v1
kind: Service
metadata:
  name: lumi-web
spec:
  template:
    metadata:
      annotations:
        autoscaling.knative.dev/maxScale: "10"
    spec:
      containers:
      - image: gcr.io/project/lumi-web
        ports:
        - containerPort: 3000
        env:
        - name: DATABASE_URL
          valueFrom:
            secretKeyRef:
              name: database-secret
              key: url
```

## 🔧 Manual Deployment

### Prerequisites

- Node.js 20 LTS
- PostgreSQL 15+
- Redis 7+
- pnpm 8+
- PM2 (recommended)

### Setup

1. **Install dependencies:**
   ```bash
   pnpm install
   ```

2. **Build applications:**
   ```bash
   pnpm build
   ```

3. **Set up database:**
   ```bash
   pnpm prisma:deploy
   pnpm prisma:seed
   ```

4. **Configure PM2:**
   ```javascript
   // ecosystem.config.js
   module.exports = {
     apps: [
       {
         name: 'lumi-bot',
         script: 'apps/bot/dist/index.js',
         instances: 1,
         autorestart: true,
         watch: false,
         max_memory_restart: '1G',
         env: {
           NODE_ENV: 'production'
         }
       },
       {
         name: 'lumi-web',
         script: 'apps/web/dist/index.js',
         instances: 2,
         autorestart: true,
         watch: false,
         max_memory_restart: '512M',
         env: {
           NODE_ENV: 'production',
           WEB_PORT: 3000
         }
       },
       {
         name: 'lumi-worker',
         script: 'apps/worker/dist/index.js',
         instances: 1,
         autorestart: true,
         watch: false,
         max_memory_restart: '512M',
         env: {
           NODE_ENV: 'production'
         }
       }
     ]
   };
   ```

5. **Start with PM2:**
   ```bash
   pm2 start ecosystem.config.js
   pm2 save
   pm2 startup
   ```

## 📊 Monitoring

### Log Management

```bash
# Docker logs
docker-compose logs -f --tail=100 bot
docker-compose logs -f --tail=100 web
docker-compose logs -f --tail=100 worker

# PM2 logs
pm2 logs lumi-bot
pm2 logs lumi-web
pm2 logs lumi-worker
```

### Metrics and Alerts

Set up monitoring with:
- Prometheus + Grafana
- DataDog
- New Relic
- AWS CloudWatch

Example health check script:
```bash
#!/bin/bash
# health-check.sh

# Check web service
if ! curl -f http://localhost:3000/health > /dev/null 2>&1; then
    echo "Web service is down!"
    # Send alert
fi

# Check database
if ! docker-compose exec -T postgres pg_isready -U postgres > /dev/null 2>&1; then
    echo "Database is down!"
    # Send alert
fi

# Check Redis
if ! docker-compose exec -T redis redis-cli ping > /dev/null 2>&1; then
    echo "Redis is down!"
    # Send alert
fi
```

### Backup Strategy

```bash
#!/bin/bash
# backup.sh

DATE=$(date +%Y%m%d_%H%M%S)

# Database backup
docker-compose exec -T postgres pg_dump -U postgres lumi_bot | gzip > "backup_db_${DATE}.sql.gz"

# Redis backup
docker-compose exec -T redis redis-cli --rdb - > "backup_redis_${DATE}.rdb"

# Upload to cloud storage
aws s3 cp "backup_db_${DATE}.sql.gz" s3://your-backup-bucket/
aws s3 cp "backup_redis_${DATE}.rdb" s3://your-backup-bucket/

# Keep only last 7 days locally
find . -name "backup_*" -mtime +7 -delete
```

## 🚨 Troubleshooting

### Common Issues

1. **Bot not responding:**
   - Check Discord token validity
   - Verify bot permissions in guild
   - Check network connectivity

2. **Database connection errors:**
   - Verify DATABASE_URL format
   - Check PostgreSQL service status
   - Ensure database exists

3. **Redis connection errors:**
   - Verify REDIS_URL format
   - Check Redis service status
   - Ensure Redis accepts connections

4. **Permission errors:**
   - Check Discord bot permissions
   - Verify role hierarchy
   - Check channel permissions

### Debugging

```bash
# Enable debug logging
LOG_LEVEL=debug

# Check service status
docker-compose ps
docker-compose logs service-name

# Database queries
docker-compose exec postgres psql -U postgres -d lumi_bot
\dt  # List tables
SELECT * FROM "Guild" LIMIT 5;

# Redis inspection
docker-compose exec redis redis-cli
KEYS *
INFO
```

## 🔄 Updates

### Rolling Updates

```bash
# Pull latest changes
git pull origin main

# Rebuild images
docker-compose build

# Rolling restart
docker-compose up -d --no-deps web
docker-compose up -d --no-deps bot
docker-compose up -d --no-deps worker

# Run migrations if needed
docker-compose exec web pnpm prisma:deploy
```

### Zero-Downtime Deployment

Use blue-green deployment or container orchestration platforms like Kubernetes for zero-downtime updates.

## 📞 Support

For deployment issues:
1. Check logs first
2. Verify configuration
3. Consult troubleshooting section
4. Create GitHub issue with details
