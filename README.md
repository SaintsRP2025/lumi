# Lumi Discord Bot

A modern, feature-rich Discord bot built with TypeScript, featuring a comprehensive ticket system, moderation tools, leveling system, and premium tiers.

## ✨ Features

### 🎫 Advanced Ticket System
- Multi-category ticket creation with custom workflows
- Automatic channel creation with proper permissions
- Claim/unclaim tickets for staff management
- Transcript generation (HTML/PDF) via background jobs
- Feedback collection and rating system
- Work hours support with out-of-hours messaging
- Auto-close on member leave

### 🛡️ Comprehensive Moderation
- Warn, mute, kick, ban commands with temporary variants
- Case management with evidence tracking
- Automod (anti-spam, anti-links, anti-invites, caps/emoji limits)
- Purge messages with filters
- Audit logging with web dashboard integration

### ⭐ Premium System
- Three tiers: Free, Pro, Enterprise
- Feature gates and rate limit bumps per tier
- Subscription management via web dashboard
- Stripe integration ready (stubbed)

### 📈 Leveling & XP System
- Message-based XP gain with cooldowns
- Level roles and milestone rewards
- Custom level-up messages
- Rank cards with Canvas generation
- Leaderboards

### 🔧 Utility Features
- AFK status management
- Sticky messages
- Polls and giveaways
- Invite tracking
- Custom embeds and reaction roles

### 🌐 Web Dashboard
- Discord OAuth2 authentication
- Guild settings management
- Ticket system configuration
- Moderation logs and analytics
- Premium subscription management
- Real-time bot status and metrics

## 🏗️ Architecture

This project uses a modern monorepo structure with:

- **packages/config**: Environment configuration with Zod validation
- **packages/shared**: Shared types, utilities, Prisma schema
- **apps/bot**: Discord bot with domain-driven architecture
- **apps/web**: Express web dashboard with EJS templates
- **apps/worker**: BullMQ background job processors

## 🚀 Quick Start

### Prerequisites

- Node.js 20 LTS
- PostgreSQL 15+
- Redis 7+
- pnpm 8+

### Development Setup

1. **Clone and install dependencies:**
   ```bash
   git clone <repository>
   cd Lumi
   pnpm install
   ```

2. **Set up environment:**
   ```bash
   cp example.env .env
   # Edit .env with your configuration
   ```

3. **Set up database:**
   ```bash
   pnpm prisma:migrate
   pnpm prisma:seed
   ```

4. **Start development servers:**
   ```bash
   # Start infrastructure
   docker-compose -f docker-compose.dev.yml up -d

   # Start all applications
   pnpm dev
   ```

### Production Deployment

1. **Using Docker Compose (Recommended):**
   ```bash
   # Copy and configure environment
   cp example.env .env
   # Edit .env for production

   # Start all services
   docker-compose up -d
   ```

2. **Manual Deployment:**
   ```bash
   # Build applications
   pnpm build

   # Run database migrations
   pnpm prisma:deploy

   # Start services
   pnpm start
   ```

## 📋 Environment Variables

See `example.env` for all available configuration options.

### Required Variables

- `DISCORD_TOKEN`: Bot token from Discord Developer Portal
- `DISCORD_CLIENT_ID`: Application ID
- `DISCORD_CLIENT_SECRET`: OAuth2 client secret
- `DATABASE_URL`: PostgreSQL connection string
- `REDIS_URL`: Redis connection string
- `SESSION_SECRET`: Secure random string for session encryption
- `API_SECRET`: Secret for internal API communication

### Optional Variables

- `TEST_GUILD_ID`: Guild ID for faster command registration in development
- `STRIPE_SECRET_KEY`: For premium subscriptions
- `LOG_LEVEL`: info, debug, warn, error
- `WORKER_CONCURRENCY`: Background job concurrency

## 🔧 Scripts

| Command | Description |
|---------|-------------|
| `pnpm dev` | Start all apps in development mode |
| `pnpm build` | Build all applications |
| `pnpm start` | Start all applications in production |
| `pnpm test` | Run tests |
| `pnpm lint` | Lint all code |
| `pnpm format` | Format code with Prettier |
| `pnpm prisma:migrate` | Run database migrations |
| `pnpm prisma:seed` | Seed database with default data |
| `pnpm prisma:studio` | Open Prisma Studio |

## 🐳 Docker

### Development
```bash
# Start infrastructure only
docker-compose -f docker-compose.dev.yml up -d

# Includes PostgreSQL, Redis, pgAdmin, Redis Commander
```

### Production
```bash
# Start all services
docker-compose up -d

# Services: postgres, redis, bot, web, worker
```

## 📊 Monitoring

### Health Checks
- Bot: `GET /health` (internal)
- Web: `GET /health`
- Worker: Process-based health check

### Metrics
- Web: `GET /metrics` - Basic application metrics
- Logs: Structured JSON logging with Pino
- Queue monitoring via Redis

## 🔒 Security

- Helmet.js for security headers
- CORS protection
- Rate limiting
- Input validation with Zod
- Secure session management
- Environment-based secrets
- Least-privilege bot permissions

## 🎯 Performance

- Redis caching for frequently accessed data
- Database query optimization with Prisma
- Background job processing with BullMQ
- Efficient Discord API usage with proper caching
- Memory-optimized Docker images

## 🧪 Testing

```bash
# Run all tests
pnpm test

# Run tests in watch mode
pnpm test:watch

# Generate coverage report
pnpm test:coverage
```

## 📚 Documentation

- [Deployment Guide](./DEPLOYMENT.md)
- [Migration Guide](./MIGRATION.md)
- [Operations Guide](./OPERATIONS.md)

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Run linting and tests
6. Submit a pull request

## 📝 License

MIT License - see [LICENSE](./LICENSE) for details.

## 🆘 Support

- Create an issue for bugs or feature requests
- Join our Discord server for community support
- Check documentation for common issues

## 🙏 Acknowledgments

- Built with Discord.js v14
- Powered by PostgreSQL and Redis
- Styled with modern web technologies
- Inspired by the original SolarisBot
