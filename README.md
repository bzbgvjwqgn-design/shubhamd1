# NovaShare - Anonymous File Sharing Platform

A production-ready anonymous file sharing platform built with Node.js, React, Backblaze B2, and Supabase.

## Features

- **Anonymous Uploads** - No registration or login required
- **5GB File Limit** - Upload large files with multipart support
- **Temporary Links** - Files automatically expire after set time
- **Direct Storage** - Files upload directly to Backblaze B2 (no server bottleneck)
- **Secure** - Presigned URLs with short TTL
- **Rate Limited** - Abuse protection built-in
- **Auto Cleanup** - Background worker removes expired files

## Architecture

```
Client → Backend API → Supabase DB
                      → Backblaze B2 (Direct Upload/Download)
```

## Tech Stack

- **Backend**: Node.js + Express + TypeScript
- **Frontend**: React + Vite + Tailwind CSS
- **Database**: Supabase (PostgreSQL)
- **Storage**: Backblaze B2 (S3-compatible)
- **Deployment**: Docker + Docker Compose

## Quick Start

### Prerequisites

- Node.js 18+
- Docker & Docker Compose (for production deployment)
- Backblaze B2 account
- Supabase account

### Local Development

1. **Clone and setup**
```bash
cd novashare
```

2. **Setup Backend**
```bash
cd backend
cp .env.example .env
# Edit .env with your credentials
npm install
npm run dev
```

3. **Setup Frontend**
```bash
cd frontend
npm install
npm run dev
```

4. **Access the app**
- Frontend: http://localhost:5173
- Backend API: http://localhost:3000

### Database Setup (Supabase)

Run this SQL in your Supabase SQL editor:

```sql
-- Files table
CREATE TABLE files (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    file_name TEXT NOT NULL,
    file_size BIGINT NOT NULL,
    storage_key TEXT NOT NULL UNIQUE,
    mime_type TEXT,
    upload_ip INET,
    session_id TEXT,
    download_count INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    is_deleted BOOLEAN DEFAULT FALSE
);

-- Indexes
CREATE INDEX idx_files_expires_at ON files(expires_at);
CREATE INDEX idx_files_created_at ON files(created_at);
CREATE INDEX idx_files_session_id ON files(session_id);

-- Enable RLS
ALTER TABLE files ENABLE ROW LEVEL SECURITY;

-- Public read policy
CREATE POLICY "Public can read non-expired files"
    ON files FOR SELECT
    USING (expires_at > NOW() AND is_deleted = FALSE);
```

### Production Deployment with Custom Domain

### Quick Deploy with f1ow.link

1. **Setup Cloudflare** (see [CLOUDFLARE_SETUP.md](CLOUDFLARE_SETUP.md))
   - Add f1ow.link to Cloudflare
   - Update nameservers
   - Configure DNS records

2. **Configure B2 CORS**
```bash
# Apply production CORS rules
b2 bucket set-cors novashare cors-production.json
```

3. **Configure Environment**
```bash
cd docker
cp .env.production.example .env.production
# Edit with your domain and credentials
```

4. **Deploy**
```bash
./deploy.sh
```

### Manual Deployment

```bash
cd docker
docker-compose -f docker-compose.prod.yml up -d
```

### DNS Records (Add to Cloudflare)

```
Type: A     Name: @     Content: YOUR_SERVER_IP     Proxy: ON
Type: A     Name: api   Content: YOUR_SERVER_IP     Proxy: ON
Type: A     Name: www   Content: YOUR_SERVER_IP     Proxy: ON
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/upload/init` | Initialize upload (returns presigned URL) |
| POST | `/api/upload/complete` | Mark upload as complete |
| POST | `/api/upload/abort` | Cancel upload |
| GET | `/api/file/:id` | Get file metadata |
| GET | `/api/file/:id/download` | Get download URL |
| GET | `/health` | Health check |
| GET | `/stats` | Platform statistics |

## Environment Variables

### Required

- `SUPABASE_URL` - Supabase project URL
- `SUPABASE_ANON_KEY` - Supabase anonymous key
- `B2_KEY_ID` - Backblaze B2 key ID
- `B2_APPLICATION_KEY` - Backblaze B2 application key
- `B2_BUCKET_NAME` - Backblaze B2 bucket name
- `B2_ENDPOINT` - Backblaze B2 S3 endpoint

### Optional

- `FRONTEND_URL` - Frontend URL for CORS
- `ALLOWED_ORIGINS` - Comma-separated CORS origins
- `LOG_LEVEL` - Logging level (debug/info/warn/error)
- `PORT` - Server port (default: 3000)

## Security Considerations

1. **Never commit `.env` files** - Add to `.gitignore`
2. **Rotate credentials regularly** - Especially if exposed
3. **Enable bucket versioning** - Backblaze B2 for recovery
4. **Configure CORS properly** - Limit to your domains only
5. **Monitor rate limits** - Adjust based on your needs
6. **Review logs** - Regularly check for abuse patterns

## Performance

- **Direct uploads** - No server bottleneck for large files
- **Multipart uploads** - Efficient handling of files >100MB
- **Presigned URLs** - Minimal backend CPU usage
- **CDN ready** - Configure Cloudflare in front of B2

## Monitoring

Health check endpoint: `GET /health`

Statistics endpoint: `GET /stats`

Logs are written to stdout in JSON format for easy parsing.

## Cost Optimization

- Direct-to-storage uploads (no bandwidth through server)
- Auto-deletion of expired files
- Efficient multipart uploads
- Optional CDN for downloads

## Scaling

Horizontal scaling:
```bash
docker-compose up -d --scale backend=5
```

Consider adding:
- Load balancer (nginx/traefik)
- Redis for rate limiting across instances
- CDN for file downloads

## License

MIT
