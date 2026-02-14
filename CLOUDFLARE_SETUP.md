# Cloudflare + Custom Domain Setup Guide

## Domain: f1ow.link

---

## Step 1: Cloudflare Account Setup

### 1.1 Create Cloudflare Account
1. Go to https://dash.cloudflare.com/sign-up
2. Sign up with your email
3. Verify email

### 1.2 Add Your Domain
1. Click "Add a Site"
2. Enter: `f1ow.link`
3. Select "Free" plan
4. Continue

### 1.3 Update Nameservers
Cloudflare will give you 2 nameservers like:
- `sarah.ns.cloudflare.com`
- `greg.ns.cloudflare.com`

**Go to your domain registrar** (where you bought f1ow.link) and update nameservers to these.

---

## Step 2: DNS Configuration in Cloudflare

Add these DNS records:

### A Records (Root Domain)
```
Type: A
Name: @
IPv4: YOUR_SERVER_IP
Proxy: Enabled (orange cloud)
TTL: Auto
```

### A Record (WWW)
```
Type: A
Name: www
IPv4: YOUR_SERVER_IP
Proxy: Enabled (orange cloud)
TTL: Auto
```

### A Record (API)
```
Type: A
Name: api
IPv4: YOUR_SERVER_IP
Proxy: Enabled (orange cloud)
TTL: Auto
```

### CNAME (Optional)
```
Type: CNAME
Name: www
Target: f1ow.link
Proxy: Enabled
```

---

## Step 3: SSL/TLS Settings

1. Go to SSL/TLS tab
2. Set **Overview** to: `Full (strict)`
3. Go to **Edge Certificates**
4. Enable **Always Use HTTPS**
5. Enable **Automatic HTTPS Rewrites**

---

## Step 4: Backblaze B2 CORS Configuration

### 4.1 Web UI Method (Easiest)
1. Go to https://secure.backblaze.com/b2_buckets.htm
2. Find "novashare" bucket
3. Click "Bucket Settings"
4. Set CORS Rules:

```
CORS Rule Name: allow-cloudflare
Allowed Origins: https://f1ow.link, https://www.f1ow.link
Allowed Headers: *
Allowed Operations: s3_put, s3_get
Max Age: 3600
```

5. Click "Update CORS Rules"

### 4.2 Or Use B2 CLI
```bash
b2 bucket set-cors novashare cors-production.json
```

Where `cors-production.json` contains:
```json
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
```

---

## Step 5: Page Rules (Optional but Recommended)

Create these page rules:

### Rule 1: Cache Static Assets
```
URL: f1ow.link/*.js*
Settings:
- Cache Level: Cache Everything
- Edge Cache TTL: 1 month
```

### Rule 2: Cache Static Assets CSS
```
URL: f1ow.link/*.css*
Settings:
- Cache Level: Cache Everything
- Edge Cache TTL: 1 month
```

---

## Step 6: Security Settings

1. Go to **Security** → **Bots**
2. Set to: **Managed Challenge**

3. Go to **Security** → **DDoS**
4. Set HTTP DDoS to: **High**

---

## Step 7: Speed Settings

1. Go to **Speed** → **Optimization**
2. Enable:
   - Auto Minify (JS, CSS, HTML)
   - Brotli compression
   - Early Hints

---

## Step 8: Update Environment Variables

### Backend (.env)
```
FRONTEND_URL=https://f1ow.link
ALLOWED_ORIGINS=https://f1ow.link,https://www.f1ow.link
```

### Frontend (.env)
```
VITE_API_URL=https://api.f1ow.link
```

---

## Step 9: Deploy with New Domain

### Option A: Using Docker (Recommended)
```bash
cd /Users/shubham/novashare/docker
docker-compose down
docker-compose up -d
```

### Option B: Using PM2
```bash
# Backend
cd backend
npm run build
pm2 start dist/index.js --name novashare-api

# Frontend
cd frontend
npm run build
# Serve with nginx or npx serve
```

---

## Step 10: Test Everything

### Test URLs:
- https://f1ow.link (Frontend)
- https://api.f1ow.link/health (Backend API)

### Test Upload:
1. Go to https://f1ow.link
2. Upload a test file
3. Verify share link works
4. Check Cloudflare analytics

---

## Troubleshooting

### Issue: SSL Certificate Error
**Fix**: In Cloudflare SSL/TLS → Overview, set to "Full (strict)"

### Issue: CORS Errors Still Appear
**Fix**: 
1. Check B2 CORS includes https://f1ow.link
2. Wait 5 minutes for propagation
3. Clear browser cache

### Issue: API Not Responding
**Fix**:
1. Check server is running: `curl https://api.f1ow.link/health`
2. Verify firewall allows ports 80/443
3. Check backend logs

---

## Cost Estimate

### Monthly Costs:
- **Domain**: ~$10/year (already paid)
- **Cloudflare**: $0 (Free plan)
- **Backblaze B2 Storage**: ~$0.005/GB/month
- **Backblaze B2 Bandwidth**: ~$0 (mostly cached by Cloudflare)
- **Server**: $5-20/month (depends on provider)

### Total: ~$5-25/month for heavy usage

---

## Monitoring

### Cloudflare Analytics:
- Requests per day
- Bandwidth saved
- Threats blocked
- Cache hit ratio

### Backblaze:
- Storage usage
- Download bandwidth
- API calls

---

Ready to proceed! Let me know when you've:
1. ✅ Created Cloudflare account
2. ✅ Added f1ow.link to Cloudflare
3. ✅ Updated nameservers at your registrar
4. ✅ Added DNS records

Then I'll help you configure everything else!
