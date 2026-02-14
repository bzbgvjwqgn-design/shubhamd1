export interface FileMetadata {
  id: string;
  file_name: string;
  file_size: number;
  storage_key: string;
  mime_type: string | null;
  upload_ip: string | null;
  session_id: string | null;
  download_count: number;
  created_at: string;
  expires_at: string;
  is_deleted: boolean;
}

export interface UploadInitRequest {
  fileName: string;
  fileSize: number;
  mimeType?: string;
  expiresInDays?: number;
}

export interface UploadInitResponse {
  fileId: string;
  uploadUrl: string;
  storageKey: string;
  expiresAt: string;
}

export interface UploadCompleteRequest {
  fileId: string;
  sessionId?: string;
}

export interface FileInfoResponse {
  id: string;
  fileName: string;
  fileSize: number;
  mimeType: string | null;
  createdAt: string;
  expiresAt: string;
  downloadCount: number;
  expiresIn: number;
  downloadUrl?: string;
}

export interface MultipartUploadInit {
  uploadId: string;
  fileId: string;
  parts: Array<{ partNumber: number; uploadUrl: string }>;
}

export interface MultipartUploadComplete {
  fileId: string;
  uploadId: string;
  parts: Array<{ partNumber: number; etag: string }>;
}

export interface PresignedUrlOptions {
  key: string;
  expiresInSeconds: number;
  contentType?: string;
}

export interface UploadSession {
  fileId: string;
  storageKey: string;
  createdAt: Date;
  expiresAt: Date;
}
