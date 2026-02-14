import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { logger } from '../utils/logger';
import { FileMetadata } from '../types';

export class DatabaseService {
  private client: SupabaseClient;

  constructor() {
    const supabaseUrl = process.env.SUPABASE_URL!;
    const supabaseKey = process.env.SUPABASE_ANON_KEY!;

    this.client = createClient(supabaseUrl, supabaseKey);
    logger.info('DatabaseService initialized');
  }

  async createFileRecord(data: {
    id: string;
    file_name: string;
    file_size: number;
    storage_key: string;
    mime_type?: string;
    upload_ip?: string;
    session_id?: string;
    expires_at: Date;
  }): Promise<FileMetadata> {
    try {
      const { data: record, error } = await this.client
        .from('files')
        .insert({
          id: data.id,
          file_name: data.file_name,
          file_size: data.file_size,
          storage_key: data.storage_key,
          mime_type: data.mime_type || null,
          upload_ip: data.upload_ip || null,
          session_id: data.session_id || null,
          expires_at: data.expires_at.toISOString(),
          download_count: 0,
          is_deleted: false,
        })
        .select()
        .single();

      if (error) {
        logger.error('Failed to create file record', { error, data });
        throw new Error(`Failed to create file record: ${error.message}`);
      }

      logger.info('File record created', { fileId: data.id, fileName: data.file_name });
      return record;
    } catch (error) {
      logger.error('Database error in createFileRecord', { error, data });
      throw error;
    }
  }

  async getFileById(id: string): Promise<FileMetadata | null> {
    try {
      const { data, error } = await this.client
        .from('files')
        .select('*')
        .eq('id', id)
        .eq('is_deleted', false)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          return null;
        }
        logger.error('Failed to get file by ID', { error, fileId: id });
        throw new Error(`Failed to get file: ${error.message}`);
      }

      return data;
    } catch (error) {
      logger.error('Database error in getFileById', { error, fileId: id });
      throw error;
    }
  }

  async incrementDownloadCount(id: string): Promise<void> {
    try {
      const { error } = await this.client.rpc('increment_download_count', {
        file_id: id,
      });

      if (error) {
        const { error: updateError } = await this.client
          .from('files')
          .update({ download_count: this.client.rpc('increment_download_count', { file_id: id }) })
          .eq('id', id);

        if (updateError) {
          logger.error('Failed to increment download count', { error: updateError, fileId: id });
        }
      }
    } catch (error) {
      logger.error('Error in incrementDownloadCount', { error, fileId: id });
    }
  }

  async markFileAsDeleted(id: string): Promise<void> {
    try {
      const { error } = await this.client
        .from('files')
        .update({ is_deleted: true })
        .eq('id', id);

      if (error) {
        logger.error('Failed to mark file as deleted', { error, fileId: id });
        throw new Error(`Failed to mark file as deleted: ${error.message}`);
      }

      logger.info('File marked as deleted', { fileId: id });
    } catch (error) {
      logger.error('Database error in markFileAsDeleted', { error, fileId: id });
      throw error;
    }
  }

  async getExpiredFiles(limit: number = 100): Promise<FileMetadata[]> {
    try {
      const { data, error } = await this.client
        .from('files')
        .select('*')
        .lte('expires_at', new Date().toISOString())
        .eq('is_deleted', false)
        .limit(limit);

      if (error) {
        logger.error('Failed to get expired files', { error });
        throw new Error(`Failed to get expired files: ${error.message}`);
      }

      return data || [];
    } catch (error) {
      logger.error('Database error in getExpiredFiles', { error });
      throw error;
    }
  }

  async getStorageKeysByIds(ids: string[]): Promise<string[]> {
    try {
      const { data, error } = await this.client
        .from('files')
        .select('storage_key')
        .in('id', ids);

      if (error) {
        logger.error('Failed to get storage keys', { error, ids });
        throw new Error(`Failed to get storage keys: ${error.message}`);
      }

      return (data || []).map((record) => record.storage_key);
    } catch (error) {
      logger.error('Database error in getStorageKeysByIds', { error });
      throw error;
    }
  }

  async deleteFilesByIds(ids: string[]): Promise<void> {
    try {
      const { error } = await this.client
        .from('files')
        .delete()
        .in('id', ids);

      if (error) {
        logger.error('Failed to delete file records', { error, ids });
        throw new Error(`Failed to delete file records: ${error.message}`);
      }

      logger.info('File records deleted', { count: ids.length });
    } catch (error) {
      logger.error('Database error in deleteFilesByIds', { error });
      throw error;
    }
  }

  async getStats(): Promise<{
    totalFiles: number;
    totalSize: number;
    activeFiles: number;
  }> {
    try {
      const { data, error } = await this.client
        .from('files')
        .select('file_size, is_deleted, expires_at')
        .gte('expires_at', new Date().toISOString());

      if (error) {
        logger.error('Failed to get stats', { error });
        throw new Error(`Failed to get stats: ${error.message}`);
      }

      const activeFiles = (data || []).filter((f) => !f.is_deleted);
      return {
        totalFiles: data?.length || 0,
        totalSize: activeFiles.reduce((sum, f) => sum + (f.file_size || 0), 0),
        activeFiles: activeFiles.length,
      };
    } catch (error) {
      logger.error('Database error in getStats', { error });
      throw error;
    }
  }
}

export const databaseService = new DatabaseService();
