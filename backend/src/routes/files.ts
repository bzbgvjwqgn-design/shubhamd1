import { Router, Request, Response } from 'express';
import { storageService } from '../services/storage';
import { databaseService } from '../services/database';
import { logger } from '../utils/logger';
import { downloadRateLimiter, apiRateLimiter } from '../middleware/rateLimiter';

const router = Router();

const DOWNLOAD_URL_EXPIRY = 300;

router.get('/:id', apiRateLimiter, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (!id || id.length < 10) {
      return res.status(400).json({ error: 'Invalid file ID' });
    }

    const file = await databaseService.getFileById(id);

    if (!file) {
      return res.status(404).json({ error: 'File not found or expired' });
    }

    const expiresAt = new Date(file.expires_at);
    const now = new Date();

    if (expiresAt <= now) {
      return res.status(410).json({ error: 'File has expired' });
    }

    const expiresIn = Math.max(0, Math.floor((expiresAt.getTime() - now.getTime()) / 1000));

    const response: any = {
      id: file.id,
      fileName: file.file_name,
      fileSize: file.file_size,
      mimeType: file.mime_type,
      createdAt: file.created_at,
      expiresAt: file.expires_at,
      downloadCount: file.download_count,
      expiresIn,
    };

    if (req.query.includeDownloadUrl === 'true') {
      const downloadUrl = await storageService.generatePresignedDownloadUrl(
        file.storage_key,
        DOWNLOAD_URL_EXPIRY
      );
      response.downloadUrl = downloadUrl;
      response.downloadUrlExpiresIn = DOWNLOAD_URL_EXPIRY;
    }

    return res.json(response);
  } catch (error) {
    logger.error('Error fetching file info', { error, fileId: req.params.id });
    return res.status(500).json({ error: 'Failed to fetch file information' });
  }
});

router.get('/:id/download', downloadRateLimiter, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (!id || id.length < 10) {
      return res.status(400).json({ error: 'Invalid file ID' });
    }

    const file = await databaseService.getFileById(id);

    if (!file) {
      return res.status(404).json({ error: 'File not found or expired' });
    }

    const expiresAt = new Date(file.expires_at);
    const now = new Date();

    if (expiresAt <= now) {
      return res.status(410).json({ error: 'File has expired' });
    }

    databaseService.incrementDownloadCount(id).catch((error) => {
      logger.error('Failed to increment download count', { error, fileId: id });
    });

    const downloadUrl = await storageService.generatePresignedDownloadUrl(
      file.storage_key,
      DOWNLOAD_URL_EXPIRY
    );

    logger.info('Download URL generated', { fileId: id, ip: req.ip });

    return res.json({
      downloadUrl,
      expiresIn: DOWNLOAD_URL_EXPIRY,
      fileName: file.file_name,
      fileSize: file.file_size,
    });
  } catch (error) {
    logger.error('Error generating download URL', { error, fileId: req.params.id });
    return res.status(500).json({ error: 'Failed to generate download URL' });
  }
});

export default router;
