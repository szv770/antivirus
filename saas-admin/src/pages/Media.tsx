import { useState, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Upload, FileImage, Plus, Trash2 } from 'lucide-react'
import { api } from '../lib/api'
import { cn } from '../lib/cn'

interface MediaFile {
  id: string
  filename: string
  url: string
  mimeType: string
  size: number
  createdAt: string
}

interface UploadResponse {
  id: string
  url: string
  filename: string
  mimeType: string
  size: number
}

export default function Media() {
  const [dragging, setDragging] = useState(false)
  const [uploadError, setUploadError] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)
  const queryClient = useQueryClient()

  const { data: files, isLoading, isError } = useQuery<MediaFile[]>({
    queryKey: ['media'],
    queryFn: () => api.get<MediaFile[]>('/api/media'),
  })

  const uploadMutation = useMutation({
    mutationFn: (file: File) => {
      const form = new FormData()
      form.append('file', file)
      return api.uploadFile<UploadResponse>('/api/upload', form)
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['media'] }),
    onError: (err) => setUploadError(err instanceof Error ? err.message : 'Upload failed'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/api/media/${id}`),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['media'] }),
  })

  const createSlideMutation = useMutation({
    mutationFn: (file: MediaFile) =>
      api.post('/api/slides', {
        type: file.mimeType.startsWith('video/') ? 'video' : 'image',
        title: file.filename,
        content: file.url,
        enabled: true,
      }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['slides'] }),
  })

  function handleFiles(fileList: FileList) {
    setUploadError('')
    Array.from(fileList).forEach((f) => uploadMutation.mutate(f))
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault()
    setDragging(false)
    if (e.dataTransfer.files.length) handleFiles(e.dataTransfer.files)
  }

  function formatSize(bytes: number) {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <h1 className="text-3xl font-medium" style={{ fontFamily: '"Cormorant Garamond", serif', color: 'var(--cream)' }}>
        Media
      </h1>

      {/* Upload Zone */}
      <div
        onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={cn(
          'rounded-2xl border-2 border-dashed p-10 text-center cursor-pointer transition-all',
          dragging ? 'bg-[var(--gold-bg)]' : 'hover:bg-[var(--surface-hover)]',
        )}
        style={{ borderColor: dragging ? 'var(--gold)' : 'var(--gold-border)' }}
      >
        <Upload size={32} className="mx-auto mb-3" style={{ color: dragging ? 'var(--gold)' : 'var(--cream-muted)' }} />
        <p className="text-sm font-medium" style={{ color: 'var(--cream-dim)' }}>
          {uploadMutation.isPending ? 'Uploading…' : 'Drop files here or click to upload'}
        </p>
        <p className="text-xs mt-1" style={{ color: 'var(--cream-muted)' }}>Images and videos</p>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/*,video/*"
          className="hidden"
          onChange={(e) => { if (e.target.files) handleFiles(e.target.files) }}
        />
      </div>

      {uploadError && (
        <p className="text-sm px-3 py-2 rounded-lg" style={{ color: 'var(--danger)', background: 'rgba(224,64,64,0.12)' }}>
          {uploadError}
        </p>
      )}

      {/* File Grid */}
      {isLoading && (
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="aspect-square rounded-xl animate-pulse" style={{ background: 'var(--surface)' }} />
          ))}
        </div>
      )}

      {isError && (
        <div className="rounded-xl p-6 text-center" style={{ background: 'var(--surface)', border: '1px solid var(--gold-border)' }}>
          <p style={{ color: 'var(--danger)' }}>Failed to load media</p>
        </div>
      )}

      {!isLoading && !isError && (!files || files.length === 0) && (
        <div className="rounded-xl p-10 text-center" style={{ background: 'var(--surface)', border: '1px solid var(--gold-border)' }}>
          <FileImage size={36} className="mx-auto mb-3" style={{ color: 'var(--cream-muted)' }} />
          <p style={{ color: 'var(--cream-dim)' }}>No media uploaded yet</p>
        </div>
      )}

      {!isLoading && files && files.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {files.map((file) => (
            <div
              key={file.id}
              className="group relative rounded-xl overflow-hidden"
              style={{ background: 'var(--surface)', border: '1px solid var(--gold-border)', aspectRatio: '1' }}
            >
              {file.mimeType.startsWith('image/') ? (
                <img
                  src={file.url}
                  alt={file.filename}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center">
                  <FileImage size={24} style={{ color: 'var(--cream-muted)' }} />
                  <p className="text-xs mt-1 px-2 text-center truncate w-full" style={{ color: 'var(--cream-muted)' }}>
                    {file.filename}
                  </p>
                </div>
              )}

              {/* Overlay */}
              <div
                className="absolute inset-0 flex flex-col items-center justify-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity"
                style={{ background: 'rgba(18,16,12,0.8)' }}
              >
                <button
                  onClick={() => createSlideMutation.mutate(file)}
                  disabled={createSlideMutation.isPending}
                  className="flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-medium"
                  style={{ background: 'var(--gold)', color: 'var(--bg)' }}
                >
                  <Plus size={12} />
                  Slide
                </button>
                <button
                  onClick={() => deleteMutation.mutate(file.id)}
                  className="flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs"
                  style={{ background: 'rgba(224,64,64,0.2)', color: 'var(--danger)', border: '1px solid rgba(224,64,64,0.4)' }}
                >
                  <Trash2 size={12} />
                  Delete
                </button>
                <p className="text-xs" style={{ color: 'var(--cream-muted)' }}>{formatSize(file.size)}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
