#!/bin/bash

# Quick Deploy Script for Lumi Bot
echo "Starting Lumi Bot deployment..."

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    echo "ERROR: Docker is not installed. Please install Docker first."
    exit 1
fi

if ! command -v docker-compose &> /dev/null; then
    echo "ERROR: Docker Compose is not installed. Please install Docker Compose first."
    exit 1
fi

# Check if .env file exists
if [ ! -f ".env" ]; then
    echo "ERROR: .env file not found. Please copy example.env to .env and configure it."
    exit 1
fi

# Check for required environment variables
source .env
if [ -z "$DISCORD_TOKEN" ] || [ "$DISCORD_TOKEN" = "your_bot_token_here" ]; then
    echo "ERROR: Please configure DISCORD_TOKEN in .env file"
    exit 1
fi

if [ -z "$DISCORD_CLIENT_ID" ] || [ "$DISCORD_CLIENT_ID" = "your_client_id_here" ]; then
    echo "ERROR: Please configure DISCORD_CLIENT_ID in .env file"
    exit 1
fi

if [ -z "$DISCORD_CLIENT_SECRET" ] || [ "$DISCORD_CLIENT_SECRET" = "your_client_secret_here" ]; then
    echo "ERROR: Please configure DISCORD_CLIENT_SECRET in .env file"
    exit 1
fi

echo "SUCCESS: Environment variables configured"

# Create uploads directory
mkdir -p uploads

# Build and start services
echo "INFO: Building Docker images..."
docker-compose build

echo "INFO: Starting database and Redis..."
docker-compose up -d postgres redis

echo "INFO: Waiting for database to be ready..."
sleep 10

echo "INFO: Running database migrations..."
docker-compose --profile migrate run --rm migrate

echo "INFO: Seeding database..."
docker-compose run --rm -w /app/packages/config bot pnpm prisma:seed

echo "INFO: Starting bot services..."
docker-compose up -d bot web worker

echo ""
echo "SUCCESS: Lumi Bot is now deployed!"
echo ""
echo "Dashboard: http://localhost:3000"
echo "Health Check: http://localhost:3000/health"
echo ""
echo "View logs with:"
echo "  docker-compose logs -f bot"
echo "  docker-compose logs -f web" 
echo "  docker-compose logs -f worker"
echo ""
echo "Stop with: docker-compose down"
echo "Restart with: docker-compose restart"
