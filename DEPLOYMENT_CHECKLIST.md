# 🚀 f1ow.link Production Deployment Checklist

## Pre-Deployment Tasks

### 1. Domain Setup ✅
- [ ] f1ow.link domain purchased
- [ ] Cloudflare account created
- [ ] Domain added to Cloudflare
- [ ] Nameservers updated at registrar
- [ ] SSL/TLS set to "Full (strict)"

### 2. Backblaze B2 Setup ✅
- [ ] CORS configured for f1ow.link
- [ ] Test upload via direct B2 URL works

### 3. Server Setup ✅
- [ ] Server/VPS provisioned (Ubuntu recommended)
- [ ] Docker & Docker Compose installed
- [ ] Ports 80, 443, 3000 open
- [ ] Static IP address assigned

### 4. Code Setup ✅
- [ ] Repository cloned to server
- [ ] `docker/.env.production` configured
- [ ] `backend/.env.production` configured
- [ ] `frontend/.env.production` configured

---

## Step-by-Step Deployment

### Step 1: Update DNS Records (Cloudflare)

Login to https://dash.cloudflare.com and add:

```
Type: A
Name: @
IPv4: YOUR_SERVER_IP
Proxy: Enabled (orange cloud)
```

```
Type: A
Name: api
IPv4: YOUR_SERVER_IP
Proxy: Enabled (orange cloud)
```

### Step 2: Configure B2 CORS

```bash
cd /Users/shubham/novashare
b2 account authorize 00372fba3fe5d6c0000000003 K003HLwvuLYc1XmG4pyrTQuWa9LfI7A
b2 bucket set-cors novashare cors-production.json
```

### Step 3: Deploy to Server

SSH into your server:

```bash
# Clone repository
git clone https://github.com/yourusername/novashare.git
cd novashare

# Configure environment
cd docker
cp .env.production.example .env.production
nano .env.production  # Edit with your values

# Deploy
./deploy.sh
```

### Step 4: Test Everything

- [ ] https://f1ow.link loads
- [ ] Upload works
- [ ] Download works
- [ ] Share links work
- [ ] Mobile responsive

---

## Post-Deployment

### Monitoring
- [ ] Cloudflare Analytics dashboard
- [ ] Backblaze usage dashboard
- [ ] Server monitoring (htop, logs)

### SSL Certificate
Cloudflare provides SSL automatically. If using custom certificates:

```bash
# Install certbot
sudo apt install certbot

# Get certificate
sudo certbot certonly --standalone -d f1ow.link -d www.f1ow.link

# Copy to docker/ssl/
sudo cp /etc/letsencrypt/live/f1ow.link/fullchain.pem docker/ssl/cert.pem
sudo cp /etc/letsencrypt/live/f1ow.link/privkey.pem docker/ssl/key.pem
```

### Backup Strategy
- [ ] Database backed up (Supabase handles this)
- [ ] Environment variables documented
- [ ] Server snapshot created

---

## Troubleshooting

### Site Not Loading
1. Check DNS propagation: `dig f1ow.link`
2. Check server is running: `docker-compose ps`
3. Check firewall: `sudo ufw status`

### Upload Fails
1. Check CORS: `curl -I -X OPTIONS -H "Origin: https://f1ow.link" B2_URL`
2. Check backend logs: `docker-compose logs backend`
3. Check file size limits in nginx

### SSL Issues
1. Check Cloudflare SSL mode: Should be "Full (strict)"
2. Check certificate expiry: `openssl s_client -connect f1ow.link:443`

---

## Scaling

### If You Need More Power:

**Option 1: Upgrade Server**
- More CPU/RAM on current VPS

**Option 2: Load Balancer**
```bash
# Scale backend instances
docker-compose up -d --scale backend=3

# Add load balancer (nginx/traefik)
```

**Option 3: CDN Optimization**
- Cloudflare Pro ($20/month) for more features
- Configure Page Rules for better caching

---

## Cost Breakdown (Monthly)

| Service | Cost |
|---------|------|
| Domain (f1ow.link) | ~$1/month |
| Cloudflare | $0 (Free) |
| Server (VPS) | $5-20/month |
| Backblaze Storage | ~$0.005/GB |
| Backblaze Bandwidth | ~$0 (cached) |
| **Total** | **~$6-25/month** |

---

## Support

If you get stuck:
1. Check logs: `docker-compose logs -f`
2. Test API: `curl https://api.f1ow.link/health`
3. Review this checklist

**Ready to launch! 🚀**
