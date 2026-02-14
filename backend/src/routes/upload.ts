import { Router, Request, Response } from 'express';
import { nanoid } from 'nanoid';
import { storageService } from '../services/storage';
import { databaseService } from '../services/database';
import { logger } from '../utils/logger';
import { uploadRateLimiter } from '../middleware/rateLimiter';
import { UploadInitRequest, UploadCompleteRequest, MultipartUploadInit, MultipartUploadComplete } from '../types';

const router = Router();

const MAX_FILE_SIZE = 5 * 1024 * 1024 * 1024; // 5GB
const CHUNK_SIZE = 100 * 1024 * 1024; // 100MB chunks
const DEFAULT_EXPIRY_DAYS = 7;
const MAX_EXPIRY_DAYS = 30;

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

router.post('/init', uploadRateLimiter, async (req: Request, res: Response) => {
  try {
    const { fileName, fileSize, mimeType, expiresInDays }: UploadInitRequest = req.body;

    if (!fileName || !fileSize) {
      return res.status(400).json({ error: 'Missing required fields: fileName, fileSize' });
    }

    if (!validateFileName(fileName)) {
      return res.status(400).json({ error: 'Invalid file name' });
    }

    if (fileSize > MAX_FILE_SIZE) {
      return res.status(413).json({ 
        error: `File size exceeds maximum allowed (${MAX_FILE_SIZE / (1024 * 1024 * 1024)}GB)` 
      });
    }

    if (fileSize <= 0) {
      return res.status(400).json({ error: 'Invalid file size' });
    }

    const sanitizedMimeType = sanitizeMimeType(mimeType);
    const expiryDays = Math.min(expiresInDays || DEFAULT_EXPIRY_DAYS, MAX_EXPIRY_DAYS);
    const expiresAt = new Date(Date.now() + expiryDays * 24 * 60 * 60 * 1000);
    
    const fileId = nanoid(20);
    const storageKey = storageService.generateStorageKey(fileName);
    const sessionId = nanoid(32);

    let isMultipart = fileSize > CHUNK_SIZE;
    
    if (isMultipart) {
      const multipartInit = await storageService.initiateMultipartUpload(
        storageKey,
        sanitizedMimeType || 'application/octet-stream'
      );

      const partCount = Math.ceil(fileSize / CHUNK_SIZE);
      const parts = await storageService.generatePartUploadUrls(
        storageKey,
        multipartInit.uploadId,
        partCount
      );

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

      logger.info('Multipart upload initialized', { 
        fileId, 
        fileName, 
        fileSize,
        parts: partCount 
      });

      return res.json({
        fileId,
        sessionId,
        uploadId: multipartInit.uploadId,
        storageKey,
        parts,
        chunkSize: CHUNK_SIZE,
        isMultipart: true,
        expiresAt: expiresAt.toISOString(),
      });
    } else {
      const uploadUrl = await storageService.generatePresignedUploadUrl({
        key: storageKey,
        expiresInSeconds: 3600,
        contentType: sanitizedMimeType || 'application/octet-stream',
      });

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

      logger.info('Upload initialized', { fileId, fileName, fileSize });

      return res.json({
        fileId,
        sessionId,
        uploadUrl,
        storageKey,
        isMultipart: false,
        expiresAt: expiresAt.toISOString(),
      });
    }
  } catch (error: any) {
    logger.error('Error in upload init', { 
      error: error.message || 'Unknown error', 
      stack: error.stack,
      body: req.body 
    });
    return res.status(500).json({ 
      error: 'Failed to initialize upload',
      details: error.message || 'Unknown error'
    });
  }
});

router.post('/complete', async (req: Request, res: Response) => {
  try {
    const { fileId, uploadId, parts, sessionId }: UploadCompleteRequest & { uploadId?: string; parts?: Array<{ partNumber: number; etag: string }> } = req.body;

    if (!fileId) {
      return res.status(400).json({ error: 'Missing fileId' });
    }

    const file = await databaseService.getFileById(fileId);
    
    if (!file) {
      return res.status(404).json({ error: 'File not found' });
    }

    if (sessionId && file.session_id !== sessionId) {
      return res.status(403).json({ error: 'Invalid session' });
    }

    if (uploadId && parts) {
      await storageService.completeMultipartUpload(file.storage_key, uploadId, parts);
      logger.info('Multipart upload completed', { fileId, uploadId });
    }

    const shareUrl = `${process.env.FRONTEND_URL || req.headers.origin}/f/${fileId}`;

    return res.json({
      success: true,
      fileId,
      shareUrl,
      fileName: file.file_name,
      fileSize: file.file_size,
      expiresAt: file.expires_at,
    });
  } catch (error) {
    logger.error('Error in upload complete', { error, body: req.body });
    return res.status(500).json({ error: 'Failed to complete upload' });
  }
});

router.post('/abort', async (req: Request, res: Response) => {
  try {
    const { fileId, sessionId, uploadId } = req.body;

    if (!fileId) {
      return res.status(400).json({ error: 'Missing fileId' });
    }

    const file = await databaseService.getFileById(fileId);
    
    if (!file) {
      return res.status(404).json({ error: 'File not found' });
    }

    if (sessionId && file.session_id !== sessionId) {
      return res.status(403).json({ error: 'Invalid session' });
    }

    await databaseService.markFileAsDeleted(fileId);
    
    try {
      await storageService.deleteFile(file.storage_key);
    } catch (storageError) {
      logger.warn('Failed to delete file from storage during abort', { 
        fileId, 
        storageKey: file.storage_key,
        error: storageError 
      });
    }

    logger.info('Upload aborted', { fileId });
    return res.json({ success: true, message: 'Upload aborted' });
  } catch (error) {
    logger.error('Error in upload abort', { error, body: req.body });
    return res.status(500).json({ error: 'Failed to abort upload' });
  }
});

export default router;
