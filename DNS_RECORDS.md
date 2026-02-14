# DNS Configuration for f1ow.link
# Add these records in Cloudflare Dashboard

## Required DNS Records:

### 1. Root Domain
Type: A
Name: @
IPv4 address: 46.225.83.30
Proxy status: Proxied (orange cloud)
TTL: Auto

### 2. WWW Subdomain
Type: A
Name: www
IPv4 address: 46.225.83.30
Proxy status: Proxied (orange cloud)
TTL: Auto

### 3. API Subdomain (optional but recommended)
Type: A
Name: api
IPv4 address: 46.225.83.30
Proxy status: Proxied (orange cloud)
TTL: Auto

### 4. Wildcard (optional - for future subdomains)
Type: A
Name: *
IPv4 address: 46.225.83.30
Proxy status: DNS only (grey cloud)
TTL: Auto

---

## After adding DNS records:

1. Wait 2-5 minutes for propagation
2. Test: ping f1ow.link
3. Should resolve to 46.225.83.30

## SSL/TLS Settings in Cloudflare:

Go to SSL/TLS tab:
- Overview: Set to "Full (strict)"
- Edge Certificates: Enable "Always Use HTTPS"
- Edge Certificates: Enable "Automatic HTTPS Rewrites"

---

## Verify DNS Propagation:

Run this command:
dig f1ow.link +short

Should output: 46.225.83.30

Or check online:
https://dnschecker.org/#A/f1ow.link
