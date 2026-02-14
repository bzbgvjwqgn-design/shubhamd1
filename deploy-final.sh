#!/bin/bash
# Run this on your Hetzner server

echo "🚀 Deploying NovaShare to f1ow.link"
echo "===================================="

# Update system
echo "📦 Updating system..."
apt-get update -qq && apt-get upgrade -y -qq

# Install Docker
echo "🐳 Installing Docker..."
apt-get install -y -qq docker.io docker-compose git python3-pip curl ufw
systemctl enable docker >/dev/null 2>&1
systemctl start docker

# Firewall
echo "🔥 Configuring firewall..."
ufw allow 22/tcp >/dev/null 2>&1
ufw allow 80/tcp >/dev/null 2>&1
ufw allow 443/tcp >/dev/null 2>&1
ufw allow 3000/tcp >/dev/null 2>&1
ufw --force enable >/dev/null 2>&1

# Clone repo
echo "📥 Downloading application..."
cd /opt
git clone https://github.com/bzbgvjwqgn-design/shubhamd1.git novashare 2>/dev/null || (cd novashare && git pull)
cd novashare

# Install B2 CLI
echo "☁️  Configuring Backblaze..."
pip3 install -q b2
b2 account authorize 00372fba3fe5d6c0000000003 K003HLwvuLYc1XmG4pyrTQuWa9LfI7A >/dev/null 2>&1

# Create CORS file
cat > cors-production.json << 'EOF'
{"corsRules":[{"corsRuleName":"allow-production","allowedOrigins":["https://f1ow.link","https://www.f1ow.link"],"allowedHeaders":["*"],"allowedOperations":["s3_put","s3_get"],"maxAgeSeconds":3600}]}
EOF
b2 bucket set-cors novashare cors-production.json >/dev/null 2>&1

# Setup environment
echo "⚙️  Configuring environment..."
cd docker
cat > .env.production << 'EOF'
NODE_ENV=production
PORT=3000
LOG_LEVEL=info
FRONTEND_URL=https://f1ow.link
ALLOWED_ORIGINS=https://f1ow.link,https://www.f1ow.link
SERVER_IP=46.225.83.30
SUPABASE_URL=https://brqjmjnuypcmaqzsmmch.supabase.co
SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJycWptam51eXBjbWFxenNtbWNoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzEwMjQwNjMsImV4cCI6MjA4NjYwMDA2M30.nr47_3SnitELWzQ1Rnj1LehmaT7RYP3TLbinDWlZ-Xk
B2_KEY_ID=00372fba3fe5d6c0000000003
B2_APPLICATION_KEY=K003HLwvuLYc1XmG4pyrTQuWa9LfI7A
B2_BUCKET_NAME=novashare
B2_ENDPOINT=s3.eu-central-003.backblazeb2.com
EOF

# Deploy
echo "🚀 Starting services..."
docker-compose -f docker-compose.prod.yml down 2>/dev/null || true
docker-compose -f docker-compose.prod.yml up -d --build

# Wait
sleep 10

# Health check
if curl -s http://localhost:3000/health | grep -q "healthy"; then
    echo "✅ Backend is running!"
else
    echo "⚠️  Backend starting up..."
fi

echo ""
echo "===================================="
echo "🎉 DEPLOYMENT COMPLETE!"
echo ""
echo "🌐 Your site: https://f1ow.link"
echo ""
echo "⏳ Wait 2-3 minutes for DNS..."
echo "Then visit https://f1ow.link"
echo ""
echo "📊 Monitor: docker-compose -f docker-compose.prod.yml logs -f"
echo "===================================="
