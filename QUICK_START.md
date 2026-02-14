# 🎯 f1ow.link Deployment Summary

## ✅ What You Need To Do

### 1. Cloudflare DNS Setup (5 minutes)
Login: https://dash.cloudflare.com

Add these 3 records:

| Type | Name | IPv4 | Proxy |
|------|------|------|-------|
| A | @ | 46.225.83.30 | ☁️ Enabled |
| A | www | 46.225.83.30 | ☁️ Enabled |
| A | api | 46.225.83.30 | ☁️ Enabled |

SSL/TLS Tab → Set to **"Full (strict)"**

---

### 2. SSH to Hetzner & Deploy (10 minutes)

```bash
# SSH into server
ssh root@46.225.83.30

# Run these commands on server:
apt update && apt install -y docker.io docker-compose git
cd /opt
git clone https://github.com/bzbgvjwqgn-design/shubhamd1.git novashare
cd novashare
cd docker
cp .env.production.example .env.production
nano .env.production  # (Verify settings)
cd ..
b2 account authorize 00372fba3fe5d6c0000000003 K003HLwvuLYc1XmG4pyrTQuWa9LfI7A
b2 bucket set-cors novashare cors-production.json
cd docker
docker-compose -f docker-compose.prod.yml up -d
ufw allow 80/tcp && ufw allow 443/tcp && ufw enable
```

---

### 3. Wait & Test (2-5 minutes)

Visit: **https://f1ow.link**

---

## 📁 Key Files Created

- `DNS_RECORDS.md` - Exact DNS settings
- `HETZNER_DEPLOY.md` - Step-by-step deployment
- `deploy-to-hetzner.sh` - Automated deployment script
- `docker-compose.prod.yml` - Production Docker config
- `CLOUDFLARE_SETUP.md` - Full Cloudflare guide

---

## 🌐 After Deployment

Your site will be live at:
- **https://f1ow.link** - Main site
- **https://api.f1ow.link** - API endpoint
- **https://www.f1ow.link** - WWW redirect

---

## 💡 Pro Tips

1. **Wait for DNS**: After adding DNS records, wait 2-5 minutes
2. **Test locally first**: Upload at http://46.225.83.30:5173 before DNS propagates
3. **Monitor**: Use `docker stats` to watch server load
4. **Scale**: Can handle thousands of users with current setup

---

## 🚨 If Something Breaks

```bash
# Check logs
ssh root@46.225.83.30
cd /opt/novashare/docker
docker-compose -f docker-compose.prod.yml logs -f

# Restart
docker-compose -f docker-compose.prod.yml restart
```

---

**Ready to go! Start with Step 1 (Cloudflare DNS)** 🚀
