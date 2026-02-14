import { Router, Request, Response } from 'express';
import { storageService } from '../services/storage';
import { databaseService } from '../services/database';
import { logger } from '../utils/logger';
import { uploadRateLimiter } from '../middleware/rateLimiter';
import fetch from 'node-fetch';

const router = Router();

const MAX_FILE_SIZE = 5 * 1024 * 1024 * 1024; // 5GB
const CHUNK_SIZE = 5 * 1024 * 1024; // 5MB chunks for server-side upload

function validateFileName(fileName: string): boolean {
  if (!fileName || fileName.length > 255) return false;
  if (fileName.includes('..') || fileName.startsWith('/')) return false;
  return true;
}

function sanitizeMimeType(mimeType: string | undefined): string | null {
  if (!mimeType) return null;
  const allowedTypes = [
    'image/', 'video/', 'audio/', 'application/pdf',
    'text/', 'application/zip', 'application/x-zip',
    'application/octet-stream'
  ];
  
  const isAllowed = allowedTypes.some(type => mimeType.startsWith(type));
  return isAllowed ? mimeType : 'application/octet-stream';
}

// Upload file directly through server (bypasses CORS)
router.post('/direct', uploadRateLimiter, async (req: Request, res: Response) => {
  try {
    const { fileName, fileSize, mimeType, fileData } = req.body;

    if (!fileName || !fileSize || !fileData) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    if (!validateFileName(fileName)) {
      return res.status(400).json({ error: 'Invalid file name' });
    }

    if (fileSize > MAX_FILE_SIZE) {
      return res.status(413).json({ 
        error: `File size exceeds maximum allowed (${MAX_FILE_SIZE / (1024 * 1024 * 1024)}GB)` 
      });
    }

    const sanitizedMimeType = sanitizeMimeType(mimeType);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    
    const { nanoid } = await import('nanoid');
    const fileId = nanoid(20);
    const storageKey = storageService.generateStorageKey(fileName);
    const sessionId = nanoid(32);

    // Decode base64 file data
    const buffer = Buffer.from(fileData, 'base64');

    // Get presigned URL
    const uploadUrl = await storageService.generatePresignedUploadUrl({
      key: storageKey,
      expiresInSeconds: 3600,
      contentType: sanitizedMimeType || 'application/octet-stream',
    });

    // Upload to B2 from server
    const uploadResponse = await fetch(uploadUrl, {
      method: 'PUT',
      body: buffer,
      headers: {
        'Content-Type': sanitizedMimeType || 'application/octet-stream',
      },
    });

    if (!uploadResponse.ok) {
      throw new Error(`Upload to storage failed: ${uploadResponse.status}`);
    }

    // Save to database
    await databaseService.createFileRecord({
      id: fileId,
      file_name: fileName,
      file_size: fileSize,
      storage_key: storageKey,
      mime_type: sanitizedMimeType,
      upload_ip: req.ip || null,
      session_id: sessionId,
      expires_at: expiresAt,
    });

    const shareUrl = `${process.env.FRONTEND_URL || `http://localhost:5173`}/f/${fileId}`;

    logger.info('Direct upload completed', { fileId, fileName, fileSize });

    return res.json({
      success: true,
      fileId,
      shareUrl,
      fileName,
      fileSize,
      expiresAt: expiresAt.toISOString(),
    });
  } catch (error: any) {
    logger.error('Error in direct upload', { error: error.message, body: req.body });
    return res.status(500).json({ 
      error: 'Upload failed',
      details: error.message 
    });
  }
});

export default router;
