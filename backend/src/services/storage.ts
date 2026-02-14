import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand, CreateMultipartUploadCommand, UploadPartCommand, CompleteMultipartUploadCommand, AbortMultipartUploadCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { nanoid } from 'nanoid';
import { logger } from '../utils/logger';
import { PresignedUrlOptions, MultipartUploadInit } from '../types';

export class StorageService {
  private s3Client: S3Client;
  private bucketName: string;
  private endpoint: string;

  constructor() {
    this.bucketName = process.env.B2_BUCKET_NAME!;
    this.endpoint = process.env.B2_ENDPOINT!;
    
    this.s3Client = new S3Client({
      endpoint: `https://${this.endpoint}`,
      region: 'eu-central-003',
      credentials: {
        accessKeyId: process.env.B2_KEY_ID!,
        secretAccessKey: process.env.B2_APPLICATION_KEY!,
      },
    });

    logger.info('StorageService initialized', { bucket: this.bucketName });
  }

  generateStorageKey(fileName: string): string {
    const timestamp = Date.now();
    const uniqueId = nanoid(10);
    const sanitizedName = fileName.replace(/[^a-zA-Z0-9.-]/g, '_');
    return `uploads/${timestamp}-${uniqueId}-${sanitizedName}`;
  }

  async generatePresignedUploadUrl(options: PresignedUrlOptions): Promise<string> {
    try {
      const command = new PutObjectCommand({
        Bucket: this.bucketName,
        Key: options.key,
        ContentType: options.contentType || 'application/octet-stream',
      });

      const url = await getSignedUrl(this.s3Client, command, {
        expiresIn: options.expiresInSeconds,
      });

      logger.debug('Generated presigned upload URL', { key: options.key });
      return url;
    } catch (error) {
      logger.error('Failed to generate presigned upload URL', { error, key: options.key });
      throw new Error('Failed to generate upload URL');
    }
  }

  async generatePresignedDownloadUrl(key: string, expiresInSeconds: number = 3600): Promise<string> {
    try {
      const command = new GetObjectCommand({
        Bucket: this.bucketName,
        Key: key,
      });

      const url = await getSignedUrl(this.s3Client, command, {
        expiresIn: expiresInSeconds,
      });

      logger.debug('Generated presigned download URL', { key });
      return url;
    } catch (error) {
      logger.error('Failed to generate presigned download URL', { error, key });
      throw new Error('Failed to generate download URL');
    }
  }

  async initiateMultipartUpload(key: string, contentType: string): Promise<MultipartUploadInit> {
    try {
      const command = new CreateMultipartUploadCommand({
        Bucket: this.bucketName,
        Key: key,
        ContentType: contentType,
      });

      const response = await this.s3Client.send(command);
      const uploadId = response.UploadId!;
      
      const fileId = nanoid(20);
      
      logger.info('Multipart upload initiated', { key, uploadId, fileId });
      
      return {
        uploadId,
        fileId,
        parts: [],
      };
    } catch (error) {
      logger.error('Failed to initiate multipart upload', { error, key });
      throw new Error('Failed to initiate multipart upload');
    }
  }

  async generatePartUploadUrls(
    key: string,
    uploadId: string,
    partCount: number
  ): Promise<Array<{ partNumber: number; uploadUrl: string }>> {
    try {
      const parts: Array<{ partNumber: number; uploadUrl: string }> = [];
      
      for (let i = 1; i <= partCount; i++) {
        const command = new UploadPartCommand({
          Bucket: this.bucketName,
          Key: key,
          UploadId: uploadId,
          PartNumber: i,
        });

        const url = await getSignedUrl(this.s3Client, command, {
          expiresIn: 3600,
        });

        parts.push({ partNumber: i, uploadUrl: url });
      }

      logger.debug('Generated part upload URLs', { key, partCount });
      return parts;
    } catch (error) {
      logger.error('Failed to generate part upload URLs', { error, key });
      throw new Error('Failed to generate part upload URLs');
    }
  }

  async completeMultipartUpload(
    key: string,
    uploadId: string,
    parts: Array<{ partNumber: number; etag: string }>
  ): Promise<void> {
    try {
      const command = new CompleteMultipartUploadCommand({
        Bucket: this.bucketName,
        Key: key,
        UploadId: uploadId,
        MultipartUpload: {
          Parts: parts.map((part) => ({
            PartNumber: part.partNumber,
            ETag: part.etag,
          })),
        },
      });

      await this.s3Client.send(command);
      logger.info('Multipart upload completed', { key, uploadId });
    } catch (error) {
      logger.error('Failed to complete multipart upload', { error, key });
      throw new Error('Failed to complete multipart upload');
    }
  }

  async deleteFile(key: string): Promise<void> {
    try {
      const command = new DeleteObjectCommand({
        Bucket: this.bucketName,
        Key: key,
      });

      await this.s3Client.send(command);
      logger.info('File deleted from storage', { key });
    } catch (error) {
      logger.error('Failed to delete file from storage', { error, key });
      throw new Error('Failed to delete file');
    }
  }

  async verifyFileExists(key: string): Promise<boolean> {
    try {
      const command = new GetObjectCommand({
        Bucket: this.bucketName,
        Key: key,
      });

      await this.s3Client.send(command);
      return true;
    } catch {
      return false;
    }
  }
}

export const storageService = new StorageService();
