# Operations Guide

This guide covers operational aspects of running Lumi Discord Bot in production.

## 🚀 Deployment Operations

### Container Management

```bash
# Start all services
docker-compose up -d

# Stop all services
docker-compose down

# Restart specific service
docker-compose restart bot
docker-compose restart web
docker-compose restart worker

# View logs
docker-compose logs -f bot
docker-compose logs -f web --tail=100

# Update services
docker-compose pull
docker-compose up -d --no-deps bot web worker
```

### Scaling Operations

#### Horizontal Scaling

```yaml
# docker-compose.override.yml
version: '3.8'
services:
  web:
    deploy:
      replicas: 3
    environment:
      - WEB_WORKERS=2
      
  worker:
    deploy:
      replicas: 2
    environment:
      - WORKER_CONCURRENCY=10
```

#### Load Balancing
```nginx
upstream lumi_web {
    server lumi_web_1:3000;
    server lumi_web_2:3000;
    server lumi_web_3:3000;
}
```

## 📊 Monitoring & Observability

### Health Checks

```bash
#!/bin/bash
# health-check.sh

# Check web service
curl -f http://localhost:3000/health || echo "Web service unhealthy"

# Check metrics endpoint
curl -f http://localhost:3000/metrics || echo "Metrics unavailable"

# Check database
docker-compose exec postgres pg_isready -U postgres || echo "Database unhealthy"

# Check Redis
docker-compose exec redis redis-cli ping || echo "Redis unhealthy"

# Check bot process
docker-compose ps bot | grep "Up" || echo "Bot service down"
```

### Log Management

#### Log Rotation
```bash
# Setup logrotate
sudo nano /etc/logrotate.d/lumi-bot

/var/log/lumi/*.log {
    daily
    missingok
    rotate 30
    compress
    delaycompress
    notifempty
    sharedscripts
    postrotate
        docker-compose restart rsyslog
    endscript
}
```

#### Centralized Logging
```yaml
# Add to docker-compose.yml
version: '3.8'
services:
  bot:
    logging:
      driver: "json-file"
      options:
        max-size: "10m"
        max-file: "3"
        labels: "service=bot"
        
  # For external log aggregation
  filebeat:
    image: docker.elastic.co/beats/filebeat:7.17.0
    volumes:
      - ./filebeat.yml:/usr/share/filebeat/filebeat.yml:ro
      - /var/lib/docker/containers:/var/lib/docker/containers:ro
      - /var/run/docker.sock:/var/run/docker.sock:ro
```

### Metrics Collection

#### Prometheus Configuration
```yaml
# prometheus.yml
global:
  scrape_interval: 15s

scrape_configs:
  - job_name: 'lumi-web'
    static_configs:
      - targets: ['web:3000']
    metrics_path: '/metrics'
    scrape_interval: 30s
```

#### Grafana Dashboard
- Import dashboard JSON from `/monitoring/grafana/`
- Configure data sources
- Set up alerting rules

### Alerting

#### Discord Webhook Alerts
```bash
#!/bin/bash
# alert.sh

WEBHOOK_URL="https://discord.com/api/webhooks/..."
MESSAGE="$1"

curl -H "Content-Type: application/json" \
     -X POST \
     -d "{\"content\":\"🚨 **Alert**: $MESSAGE\"}" \
     "$WEBHOOK_URL"
```

#### Email Alerts (SMTP)
```javascript
// alert-email.js
const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransporter({
  host: process.env.SMTP_HOST,
  port: 587,
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  }
});

async function sendAlert(subject, message) {
  await transporter.sendMail({
    from: '"Lumi Bot" <alerts@yourdomain.com>',
    to: 'admin@yourdomain.com',
    subject: `[ALERT] ${subject}`,
    text: message
  });
}
```

## 💾 Backup & Recovery

### Database Backup

#### Automated Backup Script
```bash
#!/bin/bash
# backup-database.sh

DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/opt/lumi/backups"
RETENTION_DAYS=30

# Create backup directory
mkdir -p "$BACKUP_DIR"

# Database backup
docker-compose exec -T postgres pg_dump -U postgres lumi_bot | gzip > "$BACKUP_DIR/db_backup_$DATE.sql.gz"

# Redis backup
docker-compose exec -T redis redis-cli --rdb - > "$BACKUP_DIR/redis_backup_$DATE.rdb"

# Upload to cloud storage (AWS S3)
aws s3 cp "$BACKUP_DIR/db_backup_$DATE.sql.gz" s3://lumi-backups/database/
aws s3 cp "$BACKUP_DIR/redis_backup_$DATE.rdb" s3://lumi-backups/redis/

# Cleanup old backups
find "$BACKUP_DIR" -name "*.gz" -mtime +$RETENTION_DAYS -delete
find "$BACKUP_DIR" -name "*.rdb" -mtime +$RETENTION_DAYS -delete

echo "Backup completed: $DATE"
```

#### Schedule with Cron
```bash
# Add to crontab
0 2 * * * /opt/lumi/scripts/backup-database.sh >> /var/log/lumi/backup.log 2>&1
```

### Recovery Procedures

#### Database Recovery
```bash
# Stop services
docker-compose down

# Restore PostgreSQL
gunzip -c db_backup_20240101_020000.sql.gz | docker-compose exec -T postgres psql -U postgres -d lumi_bot

# Restore Redis
docker-compose exec -T redis redis-cli --pipe < redis_backup_20240101_020000.rdb

# Start services
docker-compose up -d
```

#### Point-in-Time Recovery
```bash
# Using PostgreSQL WAL-E or pgBackRest
wal-e backup-fetch /var/lib/postgresql/data LATEST
```

## 🔄 Updates & Maintenance

### Rolling Updates

```bash
#!/bin/bash
# rolling-update.sh

# Pull latest images
docker-compose pull

# Update services one by one
services=("worker" "bot" "web")

for service in "${services[@]}"; do
    echo "Updating $service..."
    docker-compose up -d --no-deps "$service"
    
    # Wait for health check
    sleep 30
    
    # Verify service is healthy
    if ! docker-compose ps "$service" | grep "Up (healthy)"; then
        echo "Update failed for $service"
        exit 1
    fi
    
    echo "$service updated successfully"
done

echo "Rolling update completed"
```

### Zero-Downtime Deployment

#### Blue-Green Deployment
```bash
#!/bin/bash
# blue-green-deploy.sh

CURRENT_COLOR=$(docker-compose ps web | grep "Up" | head -1 | awk '{print $1}' | grep -o 'blue\|green' || echo "blue")
NEW_COLOR=$([ "$CURRENT_COLOR" = "blue" ] && echo "green" || echo "blue")

echo "Current: $CURRENT_COLOR, Deploying: $NEW_COLOR"

# Start new version
docker-compose -f docker-compose.yml -f docker-compose.$NEW_COLOR.yml up -d

# Health check
sleep 60
if curl -f http://localhost:3001/health; then
    # Switch load balancer
    nginx -s reload
    
    # Stop old version
    docker-compose -f docker-compose.$CURRENT_COLOR.yml down
    
    echo "Deployment successful: $NEW_COLOR"
else
    echo "Health check failed, rolling back"
    docker-compose -f docker-compose.$NEW_COLOR.yml down
    exit 1
fi
```

### Database Migrations

```bash
# Run migrations
docker-compose exec web pnpm prisma:migrate

# Rollback migration (if needed)
docker-compose exec web pnpm prisma migrate reset

# Check migration status
docker-compose exec web pnpm prisma migrate status
```

## 🔐 Security Operations

### Certificate Management

#### Let's Encrypt Renewal
```bash
#!/bin/bash
# renew-certificates.sh

# Check certificate expiry
certbot certificates

# Renew certificates
certbot renew --quiet

# Reload nginx
nginx -s reload

# Test SSL
openssl s_client -connect yourdomain.com:443 -servername yourdomain.com
```

### Security Monitoring

#### Log Analysis for Security Events
```bash
# Check for suspicious login attempts
grep "authentication failed" /var/log/lumi/web.log

# Monitor rate limiting
grep "rate limit exceeded" /var/log/lumi/web.log

# Check for SQL injection attempts
grep -i "select\|union\|drop\|insert" /var/log/lumi/web.log
```

#### Intrusion Detection
```bash
# Install and configure fail2ban
sudo apt install fail2ban

# Configure jail for Lumi
sudo nano /etc/fail2ban/jail.local
```

```ini
[lumi-web]
enabled = true
port = 3000
filter = lumi-web
logpath = /var/log/lumi/web.log
maxretry = 5
bantime = 3600
```

### Secrets Rotation

```bash
#!/bin/bash
# rotate-secrets.sh

# Generate new secrets
NEW_SESSION_SECRET=$(openssl rand -hex 64)
NEW_API_SECRET=$(openssl rand -hex 64)

# Update environment
sed -i "s/SESSION_SECRET=.*/SESSION_SECRET=$NEW_SESSION_SECRET/" .env
sed -i "s/API_SECRET=.*/API_SECRET=$NEW_API_SECRET/" .env

# Restart services
docker-compose restart web bot worker

echo "Secrets rotated successfully"
```

## 📈 Performance Optimization

### Database Optimization

#### Query Performance
```sql
-- Check slow queries
SELECT query, mean_time, calls, total_time
FROM pg_stat_statements
ORDER BY mean_time DESC
LIMIT 10;

-- Analyze table statistics
ANALYZE;

-- Update table statistics
VACUUM ANALYZE;
```

#### Index Optimization
```sql
-- Find missing indexes
SELECT schemaname, tablename, attname, n_distinct, correlation
FROM pg_stats
WHERE schemaname = 'public'
  AND n_distinct > 100;

-- Create performance indexes
CREATE INDEX CONCURRENTLY idx_tickets_guild_status ON "Ticket"(guildId, status);
CREATE INDEX CONCURRENTLY idx_members_guild_xp ON "Member"(guildId, xp DESC);
```

### Redis Optimization

```bash
# Check Redis memory usage
docker-compose exec redis redis-cli info memory

# Optimize Redis configuration
echo "maxmemory 512mb" >> redis.conf
echo "maxmemory-policy allkeys-lru" >> redis.conf

# Monitor Redis performance
docker-compose exec redis redis-cli --latency-history
```

### Application Optimization

#### Node.js Performance
```javascript
// Enable production optimizations
process.env.NODE_ENV = 'production';

// Optimize garbage collection
process.env.NODE_OPTIONS = '--max-old-space-size=512';

// Use clustering for CPU-intensive tasks
const cluster = require('cluster');
const numCPUs = require('os').cpus().length;

if (cluster.isMaster) {
  for (let i = 0; i < numCPUs; i++) {
    cluster.fork();
  }
} else {
  // Worker process
  require('./app.js');
}
```

## 🔍 Troubleshooting

### Common Issues

#### High Memory Usage
```bash
# Check memory usage by service
docker stats

# Check Node.js heap usage
curl http://localhost:3000/metrics | grep nodejs_heap

# Restart service if needed
docker-compose restart bot
```

#### Database Connection Pool Exhaustion
```bash
# Check active connections
docker-compose exec postgres psql -U postgres -c "SELECT count(*) FROM pg_stat_activity;"

# Check connection pool settings
grep -r "connection" packages/shared/src/db/

# Restart database connections
docker-compose restart web worker
```

#### Redis Memory Issues
```bash
# Check Redis memory
docker-compose exec redis redis-cli info memory

# Clear cache if needed
docker-compose exec redis redis-cli flushdb

# Restart Redis
docker-compose restart redis
```

### Debug Mode

```bash
# Enable debug logging
echo "LOG_LEVEL=debug" >> .env

# Restart with debug
docker-compose restart bot web worker

# Monitor debug logs
docker-compose logs -f bot | grep DEBUG
```

## 📋 Maintenance Checklist

### Daily
- [ ] Check service health
- [ ] Review error logs
- [ ] Monitor resource usage
- [ ] Verify backups completed

### Weekly
- [ ] Review performance metrics
- [ ] Check disk space
- [ ] Update system packages
- [ ] Analyze user feedback

### Monthly
- [ ] Security updates
- [ ] Certificate renewal
- [ ] Database maintenance
- [ ] Backup testing
- [ ] Performance optimization
- [ ] Documentation updates

### Quarterly
- [ ] Disaster recovery testing
- [ ] Security audit
- [ ] Capacity planning
- [ ] Dependency updates
- [ ] Staff training

## 🚨 Incident Response

### Incident Classification

**P0 - Critical**: Bot completely down, data loss
**P1 - High**: Major features broken, significant user impact  
**P2 - Medium**: Minor features broken, limited impact
**P3 - Low**: Cosmetic issues, no functional impact

### Response Procedures

#### P0/P1 Incident Response
1. **Acknowledge** within 5 minutes
2. **Assess** impact and cause
3. **Communicate** to stakeholders
4. **Mitigate** immediate impact
5. **Resolve** root cause
6. **Post-mortem** within 24 hours

#### Emergency Contacts
- Primary: ops-team@yourdomain.com
- Secondary: admin@yourdomain.com
- Discord: #ops-alerts channel

### Recovery Time Objectives

| Service | RTO | RPO |
|---------|-----|-----|
| Bot | 15 minutes | 5 minutes |
| Web Dashboard | 30 minutes | 15 minutes |
| Database | 1 hour | 1 hour |

## 📞 Support Escalation

### L1 Support (Basic Issues)
- Service restarts
- Configuration changes
- User account issues

### L2 Support (Technical Issues)
- Performance problems
- Integration issues
- Complex troubleshooting

### L3 Support (Development Issues)
- Code changes required
- Architecture decisions
- Security incidents

## 📈 Capacity Planning

### Growth Metrics
- Guilds per month
- Commands per day
- Database size growth
- Memory usage trends

### Scaling Triggers
- CPU > 80% for 5 minutes
- Memory > 90% for 5 minutes
- Database connections > 80%
- Response time > 2 seconds

### Scaling Actions
1. **Vertical scaling**: Increase resources
2. **Horizontal scaling**: Add replicas
3. **Database scaling**: Read replicas
4. **Caching**: Increase Redis capacity

This operations guide should be regularly updated as your deployment evolves and you gain operational experience.
