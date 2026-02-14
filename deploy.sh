#!/bin/bash

echo "🚀 NovaShare Production Deployment Script"
echo "=========================================="
echo ""

# Check if .env.production exists
if [ ! -f .env.production ]; then
    echo "❌ Error: .env.production not found"
    echo "Please copy .env.production.example to .env.production and fill in your values"
    exit 1
fi

# Load environment variables
export $(grep -v '^#' .env.production | xargs)

echo "📋 Configuration:"
echo "  Domain: $FRONTEND_URL"
echo "  Bucket: $B2_BUCKET_NAME"
echo ""

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    echo "❌ Docker is not installed. Please install Docker first."
    exit 1
fi

if ! command -v docker-compose &> /dev/null; then
    echo "❌ Docker Compose is not installed. Please install Docker Compose first."
    exit 1
fi

echo "🐳 Pulling latest images..."
docker-compose -f docker-compose.prod.yml pull

echo ""
echo "🏗️  Building and starting services..."
docker-compose -f docker-compose.prod.yml down
docker-compose -f docker-compose.prod.yml up -d --build

echo ""
echo "⏳ Waiting for services to start..."
sleep 10

echo ""
echo "🔍 Health Check:"
HEALTH_STATUS=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:3000/health)
if [ $HEALTH_STATUS -eq 200 ]; then
    echo "  ✅ Backend API: OK"
else
    echo "  ❌ Backend API: Failed (Status $HEALTH_STATUS)"
fi

echo ""
echo "📝 Checking logs..."
docker-compose -f docker-compose.prod.yml logs --tail=20 backend

echo ""
echo "=========================================="
echo "✅ Deployment Complete!"
echo ""
echo "🌐 Your site should be accessible at:"
echo "   $FRONTEND_URL"
echo ""
echo "📊 Monitor with:"
echo "   docker-compose -f docker-compose.prod.yml logs -f"
echo ""
echo "🛑 Stop with:"
echo "   docker-compose -f docker-compose.prod.yml down"
echo "=========================================="
