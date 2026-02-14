# 🚀 NovaShare Production Deployment Guide
## Complete Setup for f1ow.link on Hetzner + Cloudflare

---

## 📋 Prerequisites Checklist

Before you start, make sure you have:
- [ ] Domain: f1ow.link purchased and accessible
- [ ] Server: Hetzner VPS with IP 46.225.83.30
- [ ] Backblaze B2: Bucket "novashare" created
- [ ] Supabase: Database configured
- [ ] SSH access to server

---

## Part 1: Cloudflare DNS Setup (5 minutes)

### Step 1.1: Create Cloudflare Account
1. Go to https://dash.cloudflare.com/sign-up
2. Sign up with email and verify
3. Click "Add a Site"
4. Enter: `f1ow.link`
5. Select **"Free"** plan
6. Continue

### Step 1.2: Update Nameservers
Cloudflare will give you 2 nameservers like:
- `sarah.ns.cloudflare.com`
- `greg.ns.cloudflare.com`

**Go to your domain registrar** (where you bought f1ow.link):
1. Find DNS/Nameserver settings
2. Replace existing nameservers with Cloudflare's
3. Save changes
4. **Wait 5-30 minutes** for propagation

### Step 1.3: Add DNS Records
In Cloudflare Dashboard → DNS → Records:

Add these 3 records:

**Record 1 - Root Domain:**
```
Type: A
Name: @
IPv4 address: 46.225.83.30
Proxy status: Proxied (orange cloud ☁️)
TTL: Auto
```

**Record 2 - WWW:**
```
Type: A
Name: www
IPv4 address: 46.225.83.30
Proxy status: Proxied (orange cloud ☁️)
TTL: Auto
```

**Record 3 - API:**
```
Type: A
Name: api
IPv4 address: 46.225.83.30
Proxy status: Proxied (orange cloud ☁️)
TTL: Auto
```

### Step 1.4: Configure SSL/TLS
1. Go to **SSL/TLS** tab
2. Set **Overview** to: `Full (strict)`
3. Go to **Edge Certificates**
4. Enable ✅ **Always Use HTTPS**
5. Enable ✅ **Automatic HTTPS Rewrites**

---

## Part 2: Hetzner Server Setup (10 minutes)

### Step 2.1: SSH into Server
```bash
ssh root@46.225.83.30
```

### Step 2.2: Update System
```bash
apt update && apt upgrade -y
```

### Step 2.3: Install Docker & Docker Compose
```bash
# Install Docker
apt install -y docker.io docker-compose git

# Start Docker
systemctl enable docker
systemctl start docker

# Verify installation
docker --version
docker-compose --version
```

### Step 2.4: Configure Firewall
```bash
# Allow HTTP/HTTPS
ufw allow 22/tcp    # SSH
ufw allow 80/tcp    # HTTP
ufw allow 443/tcp   # HTTPS
ufw allow 3000/tcp  # Backend API

# Enable firewall
ufw enable

# Check status
ufw status
```

---

## Part 3: Clone & Configure Application (10 minutes)

### Step 3.1: Clone Repository
```bash
cd /opt
git clone https://github.com/bzbgvjwqgn-design/shubhamd1.git novashare
cd novashare
```

### Step 3.2: Configure Environment
```bash
cd docker

# Copy production environment file
cp .env.production.example .env.production

# Edit the file
nano .env.production
```

**Paste this configuration:**
```bash
# Server Configuration
NODE_ENV=production
PORT=3000
LOG_LEVEL=info

# Domain Configuration
FRONTEND_URL=https://f1ow.link
ALLOWED_ORIGINS=https://f1ow.link,https://www.f1ow.link
SERVER_IP=46.225.83.30

# Supabase Configuration (already filled)
SUPABASE_URL=https://brqjmjnuypcmaqzsmmch.supabase.co
SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJycWptam51eXBjbWFxenNtbWNoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzEwMjQwNjMsImV4cCI6MjA4NjYwMDA2M30.nr47_3SnitELWzQ1Rnj1LehmaT7RYP3TLbinDWlZ-Xk

# Backblaze B2 Configuration (already filled)
B2_KEY_ID=00372fba3fe5d6c0000000003
B2_APPLICATION_KEY=K003HLwvuLYc1XmG4pyrTQuWa9LfI7A
B2_BUCKET_NAME=novashare
B2_ENDPOINT=s3.eu-central-003.backblazeb2.com
```

Save: Press `Ctrl+O`, then `Enter`, then `Ctrl+X`

---

## Part 4: Configure Backblaze B2 CORS (5 minutes)

### Step 4.1: Install B2 CLI
```bash
# Install B2 CLI
pip3 install b2

# Or if that fails:
apt install -y python3-pip
pip3 install b2
```

### Step 4.2: Authorize B2
```bash
# Login to B2
b2 account authorize 00372fba3fe5d6c0000000003 K003HLwvuLYc1XmG4pyrTQuWa9LfI7A
```

### Step 4.3: Create CORS Configuration File
```bash
cd /opt/novashare

# Create CORS file
cat > cors-production.json << 'EOF'
{
  "corsRules": [
    {
      "corsRuleName": "allow-production",
      "allowedOrigins": [
        "https://f1ow.link",
        "https://www.f1ow.link",
        "http://localhost:5173"
      ],
      "allowedHeaders": ["*"],
      "allowedOperations": ["s3_put", "s3_get"],
      "maxAgeSeconds": 3600
    }
  ]
}
EOF
```

### Step 4.4: Apply CORS Rules
```bash
# Apply CORS to bucket
b2 bucket set-cors novashare cors-production.json

# Verify it worked
b2 bucket get-cors novashare
```

---

## Part 5: Deploy Application (5 minutes)

### Step 5.1: Build & Start Services
```bash
cd /opt/novashare/docker

# Stop any existing containers
docker-compose -f docker-compose.prod.yml down 2>/dev/null || true

# Build and start
docker-compose -f docker-compose.prod.yml up -d --build

# Wait for startup
sleep 10
```

### Step 5.2: Verify Deployment
```bash
# Check containers are running
docker-compose -f docker-compose.prod.yml ps

# Test backend health
curl http://localhost:3000/health

# Should output: {"status":"healthy",...}

# Check logs
docker-compose -f docker-compose.prod.yml logs --tail=20
```

---

## Part 6: Test Everything (5 minutes)

### Step 6.1: Wait for DNS Propagation
DNS can take 2-30 minutes. Check if it's ready:
```bash
# From your local computer (not server)
dig f1ow.link +short

# Should output: 46.225.83.30 (or Cloudflare IPs)
```

### Step 6.2: Test Main Site
1. Open browser: **https://f1ow.link**
2. You should see the NovaShare upload page
3. If you see an error, wait 5 more minutes

### Step 6.3: Test Upload
1. Select a small test file (image or text)
2. Click "Upload File"
3. Wait for completion
4. Copy the share link

### Step 6.4: Test Download
1. Open the share link in new tab
2. Verify file details display
3. Click "Download File"
4. File should download successfully

### Step 6.5: Test API Endpoint
```bash
# Should return health status
curl https://api.f1ow.link/health
```

---

## Part 7: Cloudflare Optimization (Optional but Recommended)

### Step 7.1: Enable Performance Features
1. Go to **Speed** → **Optimization**
2. Enable:
   - ✅ Auto Minify (JS, CSS, HTML)
   - ✅ Brotli compression
   - ✅ Early Hints
   - ✅ HTTP/2
   - ✅ HTTP/3 (with QUIC)

### Step 7.2: Page Rules (Free tier: 3 rules)
Create these rules for better caching:

**Rule 1 - Cache Static Assets:**
```
URL: f1ow.link/*.js*
Settings:
- Cache Level: Cache Everything
- Edge Cache TTL: 1 month
```

**Rule 2 - Cache CSS:**
```
URL: f1ow.link/*.css*
Settings:
- Cache Level: Cache Everything
- Edge Cache TTL: 1 month
```

### Step 7.3: Security Settings
1. **Security** → **Bots**: Set to "Managed Challenge"
2. **Security** → **DDoS**: Enable HTTP DDoS protection

---

## Part 8: Monitoring & Maintenance

### Daily Monitoring Commands
```bash
# View all logs
cd /opt/novashare/docker
docker-compose -f docker-compose.prod.yml logs -f

# View backend only
docker-compose -f docker-compose.prod.yml logs -f backend

# Check resource usage
docker stats

# Check disk space
df -h
```

### Updating the Application
```bash
cd /opt/novashare

# Pull latest code
git pull origin main

# Rebuild and restart
cd docker
docker-compose -f docker-compose.prod.yml down
docker-compose -f docker-compose.prod.yml up -d --build
```

### Backup Strategy
```bash
# Backup environment variables
cp /opt/novashare/docker/.env.production /root/.env.backup

# Database is backed up by Supabase automatically
# Files are in Backblaze B2 (already redundant)
```

---

## 🛠️ Troubleshooting Guide

### Problem: Site Not Loading
```bash
# Check DNS propagation
dig f1ow.link +short
nslookup f1ow.link

# Check if containers are running
docker ps

# Check server is listening
netstat -tlnp | grep :80
netstat -tlnp | grep :3000

# Restart services
cd /opt/novashare/docker
docker-compose -f docker-compose.prod.yml restart
```

### Problem: Upload Fails
```bash
# Check CORS is configured
curl -X OPTIONS \
  -H "Origin: https://f1ow.link" \
  -H "Access-Control-Request-Method: PUT" \
  https://novashare.s3.eu-central-003.backblazeb2.com/test.txt \
  -I

# Should show: Access-Control-Allow-Origin: https://f1ow.link

# Check backend logs
docker-compose -f docker-compose.prod.yml logs backend --tail=50

# Test B2 connection
b2 account authorize
b2 list-buckets
```

### Problem: SSL/HTTPS Error
1. Check Cloudflare SSL mode is "Full (strict)"
2. Wait 10 minutes for SSL certificate
3. Clear browser cache and cookies
4. Try incognito mode

### Problem: Domain Not Resolving
1. Check nameservers are updated at registrar
2. Verify DNS records in Cloudflare
3. Wait longer (up to 24 hours max)
4. Check with: https://dnschecker.org/#A/f1ow.link

---

## 📊 Expected Performance

### With Cloudflare + B2:
- **Upload Speed**: Limited by user's connection
- **Download Speed**: Fast (Cloudflare CDN)
- **Latency**: <50ms globally
- **Availability**: 99.9%+

### Bandwidth Usage:
- **Server**: ~1GB/month (API calls only)
- **Cloudflare**: Unlimited (Free tier)
- **Backblaze**: Pay only for storage (~$0.005/GB)

---

## 💰 Monthly Cost Breakdown

| Service | Cost |
|---------|------|
| Domain (f1ow.link) | ~$1/month |
| Cloudflare | $0 (Free) |
| Hetzner VPS | €3-5/month (~$4-6) |
| Backblaze Storage | $0.005/GB/month |
| Backblaze Bandwidth | ~$0 (cached by Cloudflare) |
| **Total** | **~$5-10/month** |

---

## ✅ Post-Deployment Checklist

- [ ] DNS records added in Cloudflare
- [ ] SSL/TLS set to "Full (strict)"
- [ ] B2 CORS configured for f1ow.link
- [ ] Docker installed on server
- [ ] Application deployed successfully
- [ ] https://f1ow.link loads correctly
- [ ] Upload works
- [ ] Download works
- [ ] Share links work
- [ ] API health check passes
- [ ] Firewall configured
- [ ] Monitoring setup

---

## 🎉 Success!

Your file sharing platform is now live at:
**https://f1ow.link**

### Features Working:
- ✅ Anonymous file uploads up to 5GB
- ✅ Direct-to-storage (zero server bandwidth for uploads)
- ✅ Global CDN (Cloudflare)
- ✅ Auto-expiring links (7 days)
- ✅ Download tracking
- ✅ Mobile responsive
- ✅ SSL/HTTPS secured

### Next Steps:
1. Test with real users
2. Monitor Cloudflare analytics
3. Watch Backblaze usage
4. Add custom branding (optional)
5. Scale if needed (upgrade server or add load balancer)

---

## 📞 Support

If you get stuck:
1. Check logs: `docker-compose logs -f`
2. Verify DNS: `dig f1ow.link`
3. Test API: `curl https://api.f1ow.link/health`
4. Review this guide

**Happy sharing! 🚀**
