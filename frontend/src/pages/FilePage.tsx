import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { FileIcon, Download, Clock, AlertCircle, Loader2, Calendar, Eye, ArrowLeft } from 'lucide-react'
import { fileService } from '../services/api'

interface FileInfo {
  id: string
  fileName: string
  fileSize: number
  mimeType: string | null
  createdAt: string
  expiresAt: string
  downloadCount: number
  expiresIn: number
}

export default function FilePage() {
  const { fileId } = useParams<{ fileId: string }>()
  const navigate = useNavigate()
  const [fileInfo, setFileInfo] = useState<FileInfo | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [downloading, setDownloading] = useState(false)

  useEffect(() => {
    if (fileId) {
      fetchFileInfo()
    }
  }, [fileId])

  const fetchFileInfo = async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await fileService.getInfo(fileId!)
      setFileInfo(data)
    } catch (err: any) {
      setError(err.message || 'Failed to load file information')
    } finally {
      setLoading(false)
    }
  }

  const handleDownload = async () => {
    if (!fileId) return
    
    setDownloading(true)
    try {
      const data = await fileService.getDownloadUrl(fileId)
      
      // Create a temporary link to trigger download
      const link = document.createElement('a')
      link.href = data.downloadUrl
      link.download = data.fileName
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      
      // Update download count locally
      setFileInfo(prev => prev ? {
        ...prev,
        downloadCount: prev.downloadCount + 1
      } : null)
    } catch (err: any) {
      setError(err.message || 'Download failed')
    } finally {
      setDownloading(false)
    }
  }

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  const formatExpiry = (seconds: number): string => {
    if (seconds <= 0) return 'Expired'
    const days = Math.floor(seconds / 86400)
    const hours = Math.floor((seconds % 86400) / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    
    if (days > 0) return `${days}d ${hours}h ${minutes}m`
    if (hours > 0) return `${hours}h ${minutes}m`
    return `${minutes}m`
  }

  const getFileIcon = () => {
    if (!fileInfo?.mimeType) return <FileIcon className="w-10 h-10 text-blue-600" />
    
    if (fileInfo.mimeType.startsWith('image/')) {
      return <div className="text-4xl">🖼️</div>
    } else if (fileInfo.mimeType.startsWith('video/')) {
      return <div className="text-4xl">🎬</div>
    } else if (fileInfo.mimeType.startsWith('audio/')) {
      return <div className="text-4xl">🎵</div>
    } else if (fileInfo.mimeType.includes('pdf')) {
      return <div className="text-4xl">📄</div>
    } else if (fileInfo.mimeType.includes('zip') || fileInfo.mimeType.includes('compressed')) {
      return <div className="text-4xl">📦</div>
    }
    
    return <FileIcon className="w-10 h-10 text-blue-600" />
  }

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <div className="bg-white rounded-2xl shadow-xl p-12">
          <Loader2 className="w-12 h-12 animate-spin mx-auto text-blue-600 mb-4" />
          <p className="text-gray-600">Loading file information...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16">
        <button
          onClick={() => navigate('/')}
          className="mb-6 flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to upload
        </button>
        
        <div className="bg-red-50 border border-red-200 rounded-2xl p-8 text-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-8 h-8 text-red-600" />
          </div>
          <h2 className="text-2xl font-bold text-red-900 mb-2">
            File Not Available
          </h2>
          <p className="text-red-700 mb-6">{error}</p>
          <button
            onClick={() => navigate('/')}
            className="px-6 py-3 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700 transition-colors"
          >
            Upload a new file
          </button>
        </div>
      </div>
    )
  }

  if (!fileInfo) return null

  const isExpired = fileInfo.expiresIn <= 0

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <button
        onClick={() => navigate('/')}
        className="mb-6 flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to upload
      </button>

      <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
        <div className="p-8">
          <div className="text-center mb-8">
            <div className="w-24 h-24 bg-gradient-to-br from-blue-100 to-blue-50 rounded-2xl flex items-center justify-center mx-auto mb-6">
              {getFileIcon()}
            </div>
            
            <h1 className="text-xl font-bold text-gray-900 mb-2 break-all px-4">
              {fileInfo.fileName}
            </h1>
            
            <p className="text-3xl font-bold text-blue-600">
              {formatFileSize(fileInfo.fileSize)}
            </p>
          </div>

          <div className="space-y-1 mb-8">
            <div className="flex items-center justify-between py-4 px-4 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-3 text-gray-600">
                <Clock className="w-5 h-5" />
                <span>Expires in</span>
              </div>
              <span className={`font-semibold ${isExpired ? 'text-red-600' : fileInfo.expiresIn < 3600 ? 'text-orange-600' : 'text-gray-900'}`}>
                {isExpired ? 'Expired' : formatExpiry(fileInfo.expiresIn)}
              </span>
            </div>
            
            <div className="flex items-center justify-between py-4 px-4 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-3 text-gray-600">
                <Eye className="w-5 h-5" />
                <span>Downloads</span>
              </div>
              <span className="font-semibold text-gray-900">{fileInfo.downloadCount}</span>
            </div>
            
            <div className="flex items-center justify-between py-4 px-4 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-3 text-gray-600">
                <FileIcon className="w-5 h-5" />
                <span>File type</span>
              </div>
              <span className="font-semibold text-gray-900">
                {fileInfo.mimeType || 'Unknown'}
              </span>
            </div>
            
            <div className="flex items-center justify-between py-4 px-4 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-3 text-gray-600">
                <Calendar className="w-5 h-5" />
                <span>Uploaded</span>
              </div>
              <span className="font-semibold text-gray-900">
                {new Date(fileInfo.createdAt).toLocaleDateString(undefined, {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric'
                })}
              </span>
            </div>
          </div>

          <button
            onClick={handleDownload}
            disabled={downloading || isExpired}
            className="w-full py-4 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 transition-all flex items-center justify-center gap-2 shadow-lg shadow-blue-600/30 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none"
          >
            {downloading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Preparing Download...</span>
              </>
            ) : (
              <>
                <Download className="w-5 h-5" />
                <span>{isExpired ? 'File Expired' : 'Download File'}</span>
              </>
            )}
          </button>

          {isExpired && (
            <div className="mt-4 text-center">
              <p className="text-red-600 text-sm">
                This file has expired and is no longer available for download.
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="mt-8 text-center">
        <p className="text-gray-500 text-sm">
          Want to share your own files?{' '}
          <button
            onClick={() => navigate('/')}
            className="text-blue-600 hover:text-blue-700 font-medium"
          >
            Upload now
          </button>
        </p>
      </div>
    </div>
  )
}
