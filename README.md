# Lumi Bot

A modern Discord bot with advanced ticket system, moderation tools, and premium features. Built with TypeScript, Discord.js v14, and modern best practices.

## ✨ Features

- **🎫 Advanced Ticket System**
  - Multiple categories with custom settings
  - Automatic transcripts and archiving
  - Priority levels and SLA tracking
  - Staff assignment and claiming
  - Feedback collection and analytics

- **🛡️ Smart Moderation**
  - Automated moderation with configurable rules
  - Warning system with escalation
  - Temporary and permanent punishments
  - Comprehensive audit logging
  - Appeal system

- **💎 Premium Plans**
  - Tiered subscription system
  - Enhanced limits and features
  - Custom branding options
  - Priority support

- **🌐 Web Dashboard**
  - Discord OAuth2 authentication
  - Real-time statistics and analytics
  - Easy configuration management
  - Mobile-responsive design

- **🔧 Developer Features**
  - TypeScript with strict mode
  - Comprehensive test suite
  - Docker support
  - CI/CD ready
  - Monitoring and logging

## 🚀 Quick Start

### Prerequisites

- Node.js 20 LTS or higher
- PostgreSQL 14+
- Redis 6+
- pnpm 8+

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd lumi-bot
   ```

2. **Install dependencies**
   ```bash
   pnpm install
   ```

3. **Setup environment**
   ```bash
   cp example.env .env
   # Edit .env with your configuration
   ```

4. **Setup database**
   ```bash
   pnpm prisma:migrate
   pnpm prisma:seed
   ```

5. **Start development**
   ```bash
   pnpm dev
   ```

### Configuration

#### Discord Application Setup

1. Go to the [Discord Developer Portal](https://discord.com/developers/applications)
2. Create a new application
3. Go to the "Bot" section and create a bot
4. Copy the bot token to your `.env` file
5. Go to "OAuth2" > "General" and add redirect URI: `http://localhost:3000/auth/discord/callback`
6. Copy Client ID and Client Secret to your `.env` file

#### Database Setup

1. Create a PostgreSQL database
2. Update the `DATABASE_URL` in your `.env` file
3. Run migrations: `pnpm prisma:migrate`
4. Seed initial data: `pnpm prisma:seed`

#### Redis Setup

1. Install and start Redis
2. Update the `REDIS_URL` in your `.env` file (default: `redis://localhost:6379`)

## 📁 Project Structure

```
Lumi/
├── packages/
│   ├── config/          # Environment and database configuration
│   └── shared/          # Shared types, utilities, and validators
├── apps/
│   ├── bot/            # Discord bot application
│   ├── web/            # Web dashboard
│   └── worker/         # Background job processor
├── docs/               # Documentation
├── docker/            # Docker configuration
└── scripts/           # Utility scripts
```

## 🛠️ Development

### Available Scripts

```bash
# Development
pnpm dev                # Start all services in development mode
pnpm build             # Build all packages
pnpm start             # Start all services in production mode

# Database
pnpm prisma:migrate    # Run database migrations
pnpm prisma:seed       # Seed the database
pnpm prisma:studio     # Open Prisma Studio

# Testing
pnpm test              # Run tests
pnpm test:ci           # Run tests in CI mode
pnpm lint              # Lint code
pnpm format            # Format code

# Discord Commands
pnpm deploy-commands   # Deploy slash commands to Discord
```

### Development Workflow

1. **Make changes** to the code
2. **Test locally** with `pnpm dev`
3. **Run tests** with `pnpm test`
4. **Lint and format** with `pnpm lint` and `pnpm format`
5. **Deploy commands** if needed with `pnpm deploy-commands`

## 🐳 Docker Deployment

### Quick Start with Docker Compose

1. **Copy environment file**
   ```bash
   cp example.env .env
   # Edit .env with your production values
   ```

2. **Start services**
   ```bash
   docker-compose up -d
   ```

3. **Run migrations**
   ```bash
   docker-compose exec bot pnpm prisma:migrate
   docker-compose exec bot pnpm prisma:seed
   ```

### Manual Docker Build

```bash
# Build images
docker build -f docker/Dockerfile.bot -t lumi-bot .
docker build -f docker/Dockerfile.web -t lumi-web .
docker build -f docker/Dockerfile.worker -t lumi-worker .

# Run containers
docker run -d --name lumi-bot lumi-bot
docker run -d --name lumi-web -p 3000:3000 lumi-web
docker run -d --name lumi-worker lumi-worker
```

## 📚 Documentation

- [Deployment Guide](docs/DEPLOYMENT.md)
- [Migration Guide](docs/MIGRATION.md)
- [Operations Guide](docs/OPERATIONS.md)
- [API Documentation](docs/API.md)
- [Contributing Guidelines](docs/CONTRIBUTING.md)

## 🤝 Contributing

We welcome contributions! Please see our [Contributing Guidelines](docs/CONTRIBUTING.md) for details.

### Development Setup

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Ensure all tests pass
6. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

- [Documentation](docs/)
- [GitHub Issues](https://github.com/your-username/lumi-bot/issues)
- [Discord Server](https://discord.gg/your-invite)
- Email: support@yourdomain.com

## 🙏 Acknowledgments

- [Discord.js](https://discord.js.org/) - Powerful Discord API library
- [Prisma](https://www.prisma.io/) - Next-generation ORM
- [BullMQ](https://docs.bullmq.io/) - Background job processing
- [Express](https://expressjs.com/) - Web framework
- [TypeScript](https://www.typescriptlang.org/) - Type safety

---

Made with ❤️ for Discord communities
