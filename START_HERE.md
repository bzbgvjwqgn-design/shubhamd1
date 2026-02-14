# 🚀 QUICK START - 3 Steps to Deploy

## Before You Start
Make sure you have:
- ✅ Domain f1ow.link purchased
- ✅ Hetzner server ready (IP: 46.225.83.30)
- ✅ Cloudflare account created

---

## STEP 1: Cloudflare DNS (5 minutes)

Login: https://dash.cloudflare.com

Add these DNS records:

```
Type: A  Name: @    Value: 46.225.83.30  Proxy: ON ☁️
Type: A  Name: www  Value: 46.225.83.30  Proxy: ON ☁️
Type: A  Name: api  Value: 46.225.83.30  Proxy: ON ☁️
```

SSL/TLS tab → Set to **"Full (strict)"**

---

## STEP 2: Deploy to Server (10 minutes)

SSH into your server and run ONE command:

```bash
ssh root@46.225.83.30
curl -fsSL https://raw.githubusercontent.com/bzbgvjwqgn-design/shubhamd1/main/one-click-deploy.sh | bash
```

Or manually:

```bash
ssh root@46.225.83.30
cd /opt
git clone https://github.com/bzbgvjwqgn-design/shubhamd1.git novashare
cd novashare
bash one-click-deploy.sh
```

---

## STEP 3: Test (Wait 5 minutes)

Visit: **https://f1ow.link**

Try uploading a file!

---

## 🎉 Done!

Your file sharing platform is live!

**URLs:**
- Site: https://f1ow.link
- API: https://api.f1ow.link

**Features:**
- 5GB file uploads
- Global CDN (Cloudflare)
- Auto-expiring links
- Anonymous sharing
- Mobile responsive

**Monthly Cost:** ~$5-10

---

## Troubleshooting

```bash
# Check if running
ssh root@46.225.83.30
cd /opt/novashare/docker
docker-compose -f docker-compose.prod.yml ps

# View logs
docker-compose -f docker-compose.prod.yml logs -f

# Restart
docker-compose -f docker-compose.prod.yml restart
```

---

## Full Documentation

- `FINAL_DEPLOYMENT_GUIDE.md` - Complete guide
- `CLOUDFLARE_SETUP.md` - Cloudflare details
- `HETZNER_DEPLOY.md` - Server setup

**Need help?** Check the logs or review the full deployment guide.
