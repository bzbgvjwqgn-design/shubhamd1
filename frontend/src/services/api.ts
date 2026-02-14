import { fetchAPI } from '../config/api';

export interface UploadInitRequest {
  fileName: string;
  fileSize: number;
  mimeType?: string;
  expiresInDays?: number;
}

export interface UploadInitResponse {
  fileId: string;
  sessionId?: string;
  uploadUrl?: string;
  uploadId?: string;
  storageKey?: string;
  parts?: Array<{ partNumber: number; uploadUrl: string }>;
  chunkSize?: number;
  isMultipart: boolean;
  expiresAt: string;
}

export interface UploadCompleteRequest {
  fileId: string;
  sessionId?: string;
  uploadId?: string;
  parts?: Array<{ partNumber: number; etag: string }>;
}

export interface UploadCompleteResponse {
  success: boolean;
  fileId: string;
  shareUrl: string;
  fileName: string;
  fileSize: number;
  expiresAt: string;
}

export interface FileInfo {
  id: string;
  fileName: string;
  fileSize: number;
  mimeType: string | null;
  createdAt: string;
  expiresAt: string;
  downloadCount: number;
  expiresIn: number;
}

export interface DownloadResponse {
  downloadUrl: string;
  expiresIn: number;
  fileName: string;
  fileSize: number;
}

export const uploadService = {
  async init(data: UploadInitRequest): Promise<UploadInitResponse> {
    return fetchAPI('/api/upload/init', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async complete(data: UploadCompleteRequest): Promise<UploadCompleteResponse> {
    return fetchAPI('/api/upload/complete', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async abort(data: { fileId: string; sessionId?: string; uploadId?: string }): Promise<void> {
    return fetchAPI('/api/upload/abort', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
};

export const fileService = {
  async getInfo(fileId: string): Promise<FileInfo> {
    return fetchAPI(`/api/file/${fileId}`);
  },

  async getDownloadUrl(fileId: string): Promise<DownloadResponse> {
    return fetchAPI(`/api/file/${fileId}/download`);
  },
};
