interface ProgressBarProps {
  progress: number
  uploadedBytes: number
  totalBytes: number
  speed?: string
}

export default function ProgressBar({ progress, uploadedBytes, totalBytes, speed }: ProgressBarProps) {
  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  const clampedProgress = Math.min(Math.max(progress, 0), 100)

  return (
    <div className="bg-gray-50 rounded-xl p-6">
      <div className="flex justify-between items-center mb-3">
        <span className="text-2xl font-bold text-blue-600">{Math.round(clampedProgress)}%</span>
        {speed && (
          <span className="text-sm font-medium text-gray-600 bg-white px-3 py-1 rounded-full">
            {speed}
          </span>
        )}
      </div>
      
      <div className="relative h-3 bg-gray-200 rounded-full overflow-hidden">
        <div
          className="absolute top-0 left-0 h-full bg-gradient-to-r from-blue-500 to-blue-600 rounded-full transition-all duration-300 ease-out"
          style={{ width: `${clampedProgress}%` }}
        >
          <div className="absolute inset-0 bg-white/20 animate-pulse" />
        </div>
      </div>
      
      <div className="flex justify-between mt-3 text-sm">
        <span className="text-gray-600 font-medium">{formatBytes(uploadedBytes)}</span>
        <span className="text-gray-400">{formatBytes(totalBytes)}</span>
      </div>
    </div>
  )
}
