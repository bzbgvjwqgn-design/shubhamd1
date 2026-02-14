# 🚀 Quick Deploy to Hetzner - f1ow.link

## Your Configuration:
- **Server**: Hetzner
- **IP**: 46.225.83.30
- **Domain**: f1ow.link

---

## Step 1: Configure Cloudflare DNS (Do This First!)

Login to https://dash.cloudflare.com

Add these DNS records:

```
Type: A
Name: @
IPv4: 46.225.83.30
Proxy: Enabled (orange cloud ☁️)
```

```
Type: A
Name: www
IPv4: 46.225.83.30
Proxy: Enabled (orange cloud ☁️)
```

```
Type: A
Name: api
IPv4: 46.225.83.30
Proxy: Enabled (orange cloud ☁️)
```

**SSL/TLS Settings:**
- Go to SSL/TLS tab
- Set to: **Full (strict)**
- Enable: **Always Use HTTPS**

---

## Step 2: SSH Into Your Hetzner Server

```bash
ssh root@46.225.83.30
```

---

## Step 3: Install Docker (One-Time Setup)

```bash
# Update system
apt update && apt upgrade -y

# Install Docker
apt install -y docker.io docker-compose git

# Start Docker
systemctl enable docker
systemctl start docker

# Verify
docker --version
docker-compose --version
```

---

## Step 4: Clone & Configure

```bash
# Clone repository
cd /opt
git clone https://github.com/bzbgvjwqgn-design/shubhamd1.git novashare
cd novashare

# Configure environment
cd docker
cp .env.production.example .env.production
nano .env.production
```

**Edit .env.production:**
```
FRONTEND_URL=https://f1ow.link
ALLOWED_ORIGINS=https://f1ow.link,https://www.f1ow.link,http://46.225.83.30:5173
SERVER_IP=46.225.83.30

# Your credentials (already filled):
SUPABASE_URL=https://brqjmjnuypcmaqzsmmch.supabase.co
SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
B2_KEY_ID=00372fba3fe5d6c0000000003
B2_APPLICATION_KEY=K003HLwvuLYc1XmG4pyrTQuWa9LfI7A
B2_BUCKET_NAME=novashare
B2_ENDPOINT=s3.eu-central-003.backblazeb2.com
```

Save: `Ctrl+O`, then `Ctrl+X`

---

## Step 5: Configure B2 CORS

```bash
# Install B2 CLI
pip3 install b2

# Authorize
b2 account authorize 00372fba3fe5d6c0000000003 K003HLwvuLYc1XmG4pyrTQuWa9LfI7A

# Apply CORS
cd /opt/novashare
b2 bucket set-cors novashare cors-production.json

# Verify
b2 bucket get-cors novashare
```

---

## Step 6: Deploy!

```bash
cd /opt/novashare/docker

# Deploy
docker-compose -f docker-compose.prod.yml up -d --build

# Wait for startup
sleep 10

# Check status
docker-compose -f docker-compose.prod.yml ps

# Test
curl http://localhost:3000/health
```

---

## Step 7: Open Firewall Ports

```bash
# Allow HTTP/HTTPS
ufw allow 80/tcp
ufw allow 443/tcp
ufw allow 3000/tcp

# Enable firewall
ufw enable
```

---

## Step 8: Test Your Site

Wait 2-5 minutes for DNS to propagate, then:

1. **Visit**: https://f1ow.link
2. **Test upload**: Try uploading a file
3. **Test download**: Open share link
4. **Test API**: https://api.f1ow.link/health

---

## 🔍 Monitoring Commands

```bash
# View logs
cd /opt/novashare/docker
docker-compose -f docker-compose.prod.yml logs -f

# View backend only
docker-compose -f docker-compose.prod.yml logs -f backend

# Check resource usage
docker stats

# Restart services
docker-compose -f docker-compose.prod.yml restart

# Update deployment
docker-compose -f docker-compose.prod.yml pull
docker-compose -f docker-compose.prod.yml up -d
```

---

## 🛠️ Troubleshooting

### Site Not Loading
```bash
# Check if containers are running
docker-compose -f docker-compose.prod.yml ps

# Check logs
docker-compose -f docker-compose.prod.yml logs backend

# Restart
docker-compose -f docker-compose.prod.yml restart
```

### Upload Fails
```bash
# Test B2 CORS
curl -X OPTIONS \
  -H "Origin: https://f1ow.link" \
  -H "Access-Control-Request-Method: PUT" \
  https://novashare.s3.eu-central-003.backblazeb2.com/test.txt
```

### SSL Issues
- Check Cloudflare SSL mode is "Full (strict)"
- Wait 10 minutes for SSL to propagate

---

## 🎉 Success!

Your file sharing platform is now live at:
**https://f1ow.link**

Share files anonymously with the world! 🚀
