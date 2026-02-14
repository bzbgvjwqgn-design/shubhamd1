#!/bin/bash
# One-Line Deployment Script for f1ow.link
# Run this on your Hetzner server

set -e  # Exit on error

echo "🚀 NovaShare Auto-Deploy Script"
echo "================================"
echo "Domain: f1ow.link"
echo "Server: 46.225.83.30"
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to print status
print_status() {
    echo -e "${GREEN}✓${NC} $1"
}

print_error() {
    echo -e "${RED}✗${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}⚠${NC} $1"
}

# Check if running as root
if [ "$EUID" -ne 0 ]; then 
    print_error "Please run as root (use: sudo bash deploy.sh)"
    exit 1
fi

# Update system
print_status "Updating system packages..."
apt-get update -qq
apt-get upgrade -y -qq

# Install dependencies
print_status "Installing Docker and dependencies..."
apt-get install -y -qq docker.io docker-compose git python3-pip curl ufw

# Start Docker
print_status "Starting Docker service..."
systemctl enable docker >/dev/null 2>&1
systemctl start docker

# Configure firewall
print_status "Configuring firewall..."
ufw allow 22/tcp >/dev/null 2>&1
ufw allow 80/tcp >/dev/null 2>&1
ufw allow 443/tcp >/dev/null 2>&1
ufw allow 3000/tcp >/dev/null 2>&1
ufw --force enable >/dev/null 2>&1

# Clone repository
print_status "Cloning NovaShare repository..."
if [ -d "/opt/novashare" ]; then
    print_warning "Directory exists, updating..."
    cd /opt/novashare
    git pull origin main
else
    cd /opt
    git clone https://github.com/bzbgvjwqgn-design/shubhamd1.git novashare
    cd novashare
fi

# Install B2 CLI
print_status "Installing Backblaze B2 CLI..."
pip3 install -q b2

# Authorize B2
print_status "Configuring Backblaze B2..."
b2 account authorize 00372fba3fe5d6c0000000003 K003HLwvuLYc1XmG4pyrTQuWa9LfI7A >/dev/null 2>&1 || true

# Create CORS file
print_status "Setting up CORS configuration..."
cat > /opt/novashare/cors-production.json << 'EOF'
{
  "corsRules": [
    {
      "corsRuleName": "allow-production",
      "allowedOrigins": ["https://f1ow.link", "https://www.f1ow.link"],
      "allowedHeaders": ["*"],
      "allowedOperations": ["s3_put", "s3_get"],
      "maxAgeSeconds": 3600
    }
  ]
}
EOF

# Apply CORS
b2 bucket set-cors novashare /opt/novashare/cors-production.json >/dev/null 2>&1 || print_warning "CORS may already be configured"

# Setup environment
print_status "Configuring environment..."
cd /opt/novashare/docker
if [ ! -f .env.production ]; then
    cat > .env.production << 'EOF'
# Production Environment
NODE_ENV=production
PORT=3000
LOG_LEVEL=info

# Domain
FRONTEND_URL=https://f1ow.link
ALLOWED_ORIGINS=https://f1ow.link,https://www.f1ow.link
SERVER_IP=46.225.83.30

# Supabase
SUPABASE_URL=https://brqjmjnuypcmaqzsmmch.supabase.co
SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJycWptam51eXBjbWFxenNtbWNoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzEwMjQwNjMsImV4cCI6MjA4NjYwMDA2M30.nr47_3SnitELWzQ1Rnj1LehmaT7RYP3TLbinDWlZ-Xk

# Backblaze B2
B2_KEY_ID=00372fba3fe5d6c0000000003
B2_APPLICATION_KEY=K003HLwvuLYc1XmG4pyrTQuWa9LfI7A
B2_BUCKET_NAME=novashare
B2_ENDPOINT=s3.eu-central-003.backblazeb2.com
EOF
    print_status "Created .env.production"
fi

# Load environment
export $(grep -v '^#' .env.production | xargs)

# Deploy
print_status "Building and starting containers..."
docker-compose -f docker-compose.prod.yml down 2>/dev/null || true
docker-compose -f docker-compose.prod.yml pull
docker-compose -f docker-compose.prod.yml up -d --build

# Wait for startup
print_status "Waiting for services to start..."
sleep 10

# Health check
print_status "Running health checks..."
HEALTH=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:3000/health || echo "000")

if [ "$HEALTH" = "200" ]; then
    print_status "Backend API is healthy!"
else
    print_error "Backend health check failed (status: $HEALTH)"
    print_warning "Check logs: docker-compose -f docker-compose.prod.yml logs backend"
fi

# Show status
print_status "Checking container status..."
docker-compose -f docker-compose.prod.yml ps

echo ""
echo "=============================================="
echo -e "${GREEN}🎉 Deployment Complete!${NC}"
echo ""
echo "🌐 Your site: https://f1ow.link"
echo "🔧 API endpoint: https://api.f1ow.link"
echo ""
echo "📋 Next Steps:"
echo "1. Add DNS records in Cloudflare:"
echo "   - A record @ → 46.225.83.30"
echo "   - A record www → 46.225.83.30"
echo "   - A record api → 46.225.83.30"
echo ""
echo "2. Set SSL/TLS to 'Full (strict)' in Cloudflare"
echo ""
echo "3. Wait 5 minutes for DNS propagation"
echo ""
echo "4. Visit https://f1ow.link"
echo ""
echo "🔍 Useful commands:"
echo "   View logs: docker-compose -f docker-compose.prod.yml logs -f"
echo "   Restart: docker-compose -f docker-compose.prod.yml restart"
echo "   Update: cd /opt/novashare && git pull && ./deploy.sh"
echo "=============================================="
