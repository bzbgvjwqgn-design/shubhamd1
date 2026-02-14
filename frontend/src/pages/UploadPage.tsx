import { useState, useCallback } from 'react'
import { Upload, Clock, Copy, CheckCircle, AlertCircle, File, X, Shield, Zap } from 'lucide-react'
import { uploadService } from '../services/api'
import FileDropzone from '../components/FileDropzone'
import ProgressBar from '../components/ProgressBar'

interface UploadState {
  status: 'idle' | 'uploading' | 'success' | 'error'
  progress: number
  uploadedBytes: number
  speed: string
  shareUrl?: string
  error?: string
  fileName?: string
  expiresAt?: string
}

export default function UploadPage() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [uploadState, setUploadState] = useState<UploadState>({
    status: 'idle',
    progress: 0,
    uploadedBytes: 0,
    speed: '',
  })
  const [copied, setCopied] = useState(false)

  const handleFileSelect = useCallback((file: File) => {
    setSelectedFile(file)
    setUploadState({
      status: 'idle',
      progress: 0,
      uploadedBytes: 0,
      speed: '',
    })
  }, [])

  const uploadFile = async () => {
    if (!selectedFile) return

    setUploadState({ status: 'uploading', progress: 0, uploadedBytes: 0, speed: 'Reading file...' })
    const uploadStartTime = Date.now()

    try {
      // Read file as base64
      const reader = new FileReader()
      
      reader.onload = async (e) => {
        try {
          const base64Data = (e.target?.result as string).split(',')[1]
          
          setUploadState(prev => ({ ...prev, progress: 30, speed: 'Uploading to server...' }))

          // Upload through backend (bypasses CORS)
          const response = await fetch('/api/upload-direct/direct', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              fileName: selectedFile.name,
              fileSize: selectedFile.size,
              mimeType: selectedFile.type || 'application/octet-stream',
              fileData: base64Data,
            }),
          })

          if (!response.ok) {
            const error = await response.json()
            throw new Error(error.error || 'Upload failed')
          }

          const result = await response.json()
          const uploadedBytes = selectedFile.size
          const elapsed = (Date.now() - uploadStartTime) / 1000
          const speed = uploadedBytes / elapsed

          setUploadState({
            status: 'success',
            progress: 100,
            uploadedBytes,
            speed: `${(speed / 1024 / 1024).toFixed(1)} MB/s`,
            shareUrl: result.shareUrl,
            fileName: result.fileName,
            expiresAt: result.expiresAt,
          })
        } catch (error: any) {
          setUploadState({
            status: 'error',
            progress: 0,
            uploadedBytes: 0,
            speed: '',
            error: error.message || 'Upload failed. Please try again.',
          })
        }
      }

      reader.onerror = () => {
        setUploadState({
          status: 'error',
          progress: 0,
          uploadedBytes: 0,
          speed: '',
          error: 'Failed to read file',
        })
      }

      reader.readAsDataURL(selectedFile)
    } catch (error: any) {
      setUploadState({
        status: 'error',
        progress: 0,
        uploadedBytes: 0,
        speed: '',
        error: error.message || 'Upload failed. Please try again.',
      })
    }
  }

  const copyToClipboard = async () => {
    if (uploadState.shareUrl) {
      await navigator.clipboard.writeText(uploadState.shareUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const formatExpiry = (dateString: string): string => {
    const date = new Date(dateString)
    const now = new Date()
    const diff = date.getTime() - now.getTime()
    const days = Math.ceil(diff / (1000 * 60 * 60 * 24))
    return `${days} day${days !== 1 ? 's' : ''}`
  }

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  const resetUpload = () => {
    setSelectedFile(null)
    setUploadState({ status: 'idle', progress: 0, uploadedBytes: 0, speed: '' })
    setCopied(false)
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="text-center mb-10">
        <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-600 rounded-2xl mb-6 shadow-lg shadow-blue-600/30">
          <Upload className="w-8 h-8 text-white" />
        </div>
        <h1 className="text-4xl font-bold text-gray-900 mb-3">
          Anonymous File Sharing
        </h1>
        <p className="text-lg text-gray-600 max-w-xl mx-auto">
          Upload files up to 5GB and share instantly. No registration required.
        </p>
      </div>

      <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
        {uploadState.status === 'success' ? (
          <div className="p-8">
            <div className="text-center">
              <div className="inline-flex items-center justify-center w-20 h-20 bg-green-100 rounded-full mb-6">
                <CheckCircle className="w-10 h-10 text-green-600" />
              </div>
              
              <h2 className="text-2xl font-bold text-gray-900 mb-2">
                Upload Complete!
              </h2>
              <p className="text-gray-600 mb-6 flex items-center justify-center gap-2">
                <File className="w-4 h-4" />
                {uploadState.fileName}
                <span className="text-gray-400">•</span>
                <span className="text-gray-500">{formatFileSize(selectedFile?.size || 0)}</span>
              </p>

              <div className="bg-gray-50 rounded-xl p-6 mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2 text-left">
                  Share Link
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={uploadState.shareUrl}
                    readOnly
                    className="flex-1 px-4 py-3 bg-white border border-gray-200 rounded-lg text-sm font-mono text-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <button
                    onClick={copyToClipboard}
                    className={`px-6 py-3 rounded-lg font-medium transition-all flex items-center gap-2 ${
                      copied 
                        ? 'bg-green-600 text-white' 
                        : 'bg-blue-600 text-white hover:bg-blue-700'
                    }`}
                  >
                    {copied ? (
                      <>
                        <CheckCircle className="w-4 h-4" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {uploadState.expiresAt && (
                <div className="flex items-center justify-center gap-2 text-sm text-gray-500 mb-6">
                  <Clock className="w-4 h-4" />
                  <span>Link expires in {formatExpiry(uploadState.expiresAt)}</span>
                </div>
              )}

              <button
                onClick={resetUpload}
                className="text-blue-600 hover:text-blue-700 font-medium"
              >
                Upload another file
              </button>
            </div>
          </div>
        ) : (
          <div className="p-8">
            <FileDropzone
              onFileSelect={handleFileSelect}
              disabled={uploadState.status === 'uploading'}
            />

            {selectedFile && uploadState.status === 'idle' && (
              <div className="mt-6 flex items-center justify-between bg-gray-50 rounded-lg p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                    <File className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">{selectedFile.name}</p>
                    <p className="text-sm text-gray-500">{formatFileSize(selectedFile.size)}</p>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedFile(null)}
                  className="p-2 text-gray-400 hover:text-red-500 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            )}

            {uploadState.status === 'uploading' && (
              <div className="mt-6 space-y-4">
                <ProgressBar
                  progress={uploadState.progress}
                  uploadedBytes={uploadState.uploadedBytes}
                  totalBytes={selectedFile?.size || 0}
                  speed={uploadState.speed}
                />
              </div>
            )}

            {uploadState.status === 'error' && (
              <div className="mt-6 flex items-center gap-3 bg-red-50 border border-red-200 rounded-lg p-4">
                <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
                <div>
                  <p className="text-red-800 font-medium">Upload Failed</p>
                  <p className="text-red-600 text-sm">{uploadState.error}</p>
                </div>
              </div>
            )}

            {selectedFile && uploadState.status === 'idle' && (
              <button
                onClick={uploadFile}
                className="mt-6 w-full py-4 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 transition-all flex items-center justify-center gap-2 shadow-lg shadow-blue-600/30"
              >
                <Upload className="w-5 h-5" />
                <span>Upload File</span>
              </button>
            )}
          </div>
        )}
      </div>

      <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl p-6 border border-gray-100 text-center">
          <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center mx-auto mb-4">
            <Zap className="w-6 h-6 text-blue-600" />
          </div>
          <h3 className="font-semibold text-gray-900 mb-1">5GB Max</h3>
          <p className="text-sm text-gray-500">Upload large files with multipart support</p>
        </div>
        
        <div className="bg-white rounded-xl p-6 border border-gray-100 text-center">
          <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center mx-auto mb-4">
            <Shield className="w-6 h-6 text-green-600" />
          </div>
          <h3 className="font-semibold text-gray-900 mb-1">Anonymous</h3>
          <p className="text-sm text-gray-500">No registration or personal data required</p>
        </div>
        
        <div className="bg-white rounded-xl p-6 border border-gray-100 text-center">
          <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center mx-auto mb-4">
            <Clock className="w-6 h-6 text-purple-600" />
          </div>
          <h3 className="font-semibold text-gray-900 mb-1">Auto Expire</h3>
          <p className="text-sm text-gray-500">Files automatically deleted after 7 days</p>
        </div>
      </div>
    </div>
  )
}
