import { storageService } from '../services/storage';
import { databaseService } from '../services/database';
import { logger } from '../utils/logger';

const BATCH_SIZE = 50;
const CLEANUP_INTERVAL = 60 * 60 * 1000;

export class CleanupWorker {
  private isRunning: boolean = false;
  private intervalId: NodeJS.Timeout | null = null;

  async cleanupExpiredFiles(): Promise<{ deleted: number; failed: number }> {
    let totalDeleted = 0;
    let totalFailed = 0;

    try {
      logger.info('Starting cleanup of expired files');

      while (true) {
        const expiredFiles = await databaseService.getExpiredFiles(BATCH_SIZE);

        if (expiredFiles.length === 0) {
          break;
        }

        const storageKeys: string[] = [];
        const fileIds: string[] = [];
        const failedFiles: string[] = [];

        for (const file of expiredFiles) {
          try {
            await storageService.deleteFile(file.storage_key);
            storageKeys.push(file.storage_key);
            fileIds.push(file.id);
            totalDeleted++;
          } catch (error) {
            logger.error('Failed to delete file from storage', {
              error,
              fileId: file.id,
              storageKey: file.storage_key,
            });
            failedFiles.push(file.id);
            totalFailed++;
          }
        }

        if (fileIds.length > 0) {
          try {
            await databaseService.deleteFilesByIds(fileIds);
            logger.info('Deleted file records from database', { count: fileIds.length });
          } catch (error) {
            logger.error('Failed to delete file records from database', { error, fileIds });
          }
        }

        for (const fileId of failedFiles) {
          try {
            await databaseService.markFileAsDeleted(fileId);
          } catch (error) {
            logger.error('Failed to mark file as deleted', { error, fileId });
          }
        }

        if (expiredFiles.length < BATCH_SIZE) {
          break;
        }
      }

      logger.info('Cleanup completed', { deleted: totalDeleted, failed: totalFailed });
      return { deleted: totalDeleted, failed: totalFailed };
    } catch (error) {
      logger.error('Error during cleanup', { error });
      return { deleted: totalDeleted, failed: totalFailed };
    }
  }

  async cleanupOrphanedFiles(): Promise<void> {
    logger.info('Orphaned file cleanup not implemented yet');
  }

  start(): void {
    if (this.isRunning) {
      logger.warn('Cleanup worker already running');
      return;
    }

    this.isRunning = true;
    logger.info('Starting cleanup worker', { interval: `${CLEANUP_INTERVAL / 1000}s` });

    this.intervalId = setInterval(async () => {
      try {
        await this.cleanupExpiredFiles();
      } catch (error) {
        logger.error('Error in cleanup interval', { error });
      }
    }, CLEANUP_INTERVAL);

    this.cleanupExpiredFiles().catch((error) => {
      logger.error('Error in initial cleanup', { error });
    });
  }

  stop(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.isRunning = false;
    logger.info('Cleanup worker stopped');
  }

  isActive(): boolean {
    return this.isRunning;
  }
}

export const cleanupWorker = new CleanupWorker();

if (require.main === module) {
  cleanupWorker.start();
  
  process.on('SIGINT', () => {
    cleanupWorker.stop();
    process.exit(0);
  });
  
  process.on('SIGTERM', () => {
    cleanupWorker.stop();
    process.exit(0);
  });
}
