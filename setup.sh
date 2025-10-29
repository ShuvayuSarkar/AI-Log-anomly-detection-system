#!/bin/bash

# Setup script for Real-Time AI Log Anomaly Detection System

echo "=================================================="
echo "  Real-Time AI Log Anomaly Detection Setup"
echo "=================================================="
echo ""

# Check if .env exists
if [ ! -f .env ]; then
    echo "⚠️  .env file not found. Creating from .env.example..."
    cp .env.example .env
    echo "✅ Created .env file"
    echo ""
    echo "📝 Please edit .env and add your Hugging Face API key:"
    echo "   nano .env"
    echo ""
    echo "Get your API key here: https://huggingface.co/settings/tokens"
    echo ""
    read -p "Press Enter once you've added your API key..."
fi

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker is not running. Please start Docker and try again."
    exit 1
fi

echo "✅ Docker is running"
echo ""

# Check if docker-compose is available
if ! command -v docker-compose &> /dev/null; then
    echo "❌ docker-compose not found. Please install docker-compose."
    exit 1
fi

echo "✅ docker-compose is available"
echo ""

# Build and start services
echo "🔨 Building Docker images..."
docker-compose build

echo ""
echo "🚀 Starting services..."
docker-compose up -d

echo ""
echo "⏳ Waiting for services to be ready..."
sleep 10

# Check if services are running
if docker-compose ps | grep -q "Up"; then
    echo ""
    echo "=================================================="
    echo "  ✅ System is up and running!"
    echo "=================================================="
    echo ""
    echo "🌐 Dashboard:     http://localhost"
    echo "📊 Redis:         localhost:6379"
    echo "🔧 tRPC API:      http://localhost/api/trpc"
    echo ""
    echo "📝 Useful commands:"
    echo "  - View logs:           docker-compose logs -f"
    echo "  - View AI worker:      docker logs -f log-anomaly-ai-worker"
    echo "  - View dashboard:      docker logs -f log-anomaly-frontend"
    echo "  - Stop system:         docker-compose down"
    echo "  - Restart system:      docker-compose restart"
    echo ""
    echo "🔍 Monitor Redis streams:"
    echo "  docker exec -it log-anomaly-redis redis-cli XLEN app-logs"
    echo ""
else
    echo ""
    echo "⚠️  Some services may not have started correctly."
    echo "Check logs with: docker-compose logs"
fi
