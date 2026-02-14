#!/bin/bash

echo "🚀 Deploying NovaShare to Hetzner Server"
echo "=========================================="
echo "Server IP: 46.225.83.30"
echo "Domain: f1ow.link"
echo ""

# Configuration
SERVER_IP="46.225.83.30"
SERVER_USER="root"  # Change if you use different user
PROJECT_DIR="/opt/novashare"

echo "📤 Copying files to server..."

# Create project directory on server
ssh ${SERVER_USER}@${SERVER_IP} "mkdir -p ${PROJECT_DIR}"

# Copy project files (excluding node_modules and .git)
rsync -avz --exclude='node_modules' --exclude='.git' --exclude='dist' \
  /Users/shubham/novashare/ ${SERVER_USER}@${SERVER_IP}:${PROJECT_DIR}/

echo ""
echo "🔧 Installing dependencies on server..."

ssh ${SERVER_USER}@${SERVER_IP} << 'REMOTE_COMMANDS'
  cd /opt/novashare
  
  # Install Docker if not present
  if ! command -v docker &> /dev/null; then
    echo "Installing Docker..."
    apt-get update
    apt-get install -y docker.io docker-compose
    systemctl enable docker
    systemctl start docker
  fi
  
  # Setup environment
  cd docker
  if [ ! -f .env.production ]; then
    cp .env.production.example .env.production
    echo "⚠️  Please edit /opt/novashare/docker/.env.production with your credentials"
  fi
  
  # Deploy
  docker-compose -f docker-compose.prod.yml down 2>/dev/null || true
  docker-compose -f docker-compose.prod.yml up -d --build
  
  echo ""
  echo "✅ Deployment complete!"
  echo "🌐 Site will be available at: https://f1ow.link"
  echo "⏳ Waiting for services to start..."
  sleep 5
  
  # Health check
  curl -s http://localhost:3000/health || echo "⚠️  Backend health check failed"
  
  # Show status
  docker-compose -f docker-compose.prod.yml ps
REMOTE_COMMANDS

echo ""
echo "=========================================="
echo "🎉 Deployment Complete!"
echo ""
echo "📋 Next steps:"
echo "1. Add DNS records in Cloudflare (see DNS_RECORDS.md)"
echo "2. Wait 2-5 minutes for DNS propagation"
echo "3. Visit: https://f1ow.link"
echo ""
echo "🔍 Monitor logs:"
echo "   ssh root@46.225.83.30 'cd /opt/novashare && docker-compose -f docker/docker-compose.prod.yml logs -f'"
echo "=========================================="
