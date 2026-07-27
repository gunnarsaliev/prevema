'use client'

import { useRouter } from 'next/navigation'
import { useRef, useState, useTransition } from 'react'
import { Plus, Upload } from 'lucide-react'
import { handleEntityDelete } from '@/lib/entity-actions'
import { AssetCard } from '@/components/shared/AssetCard'
import { AssetGridToolbar } from './AssetGridToolbar'
import { uploadMedia } from './actions'

const MAX_MEDIA_FILE_SIZE = 10 * 1024 * 1024
const ACCEPTED_MEDIA_TYPES = ['image/jpeg', 'image/png', 'image/webp']

type Media = {
  id: number
  alt?: string | null
  filename?: string | null
  url?: string | null
  thumbnailURL?: string | null
  mimeType?: string | null
  filesize?: number | null
  width?: number | null
  height?: number | null
  updatedAt: string
}

interface MediaListProps {
  media: Media[]
}

export function MediaList({ media }: MediaListProps) {
  const router = useRouter()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [deletingId, setDeletingId] = useState<number | null>(null)
  const [isUploading, startUploadTransition] = useTransition()
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const filteredMedia = media.filter((file) =>
    (file.filename ?? '').toLowerCase().includes(searchQuery.toLowerCase()),
  )

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    if (!ACCEPTED_MEDIA_TYPES.includes(file.type)) {
      setUploadError('Only JPG, PNG, and WebP images are accepted.')
      return
    }

    if (file.size > MAX_MEDIA_FILE_SIZE) {
      setUploadError('Images must be 10 MB or smaller.')
      return
    }

    setUploadError(null)
    startUploadTransition(async () => {
      const formData = new FormData()
      formData.set('file', file)
      const result = await uploadMedia(formData)
      if (!result.success) {
        setUploadError(result.message)
        return
      }
      router.refresh()
    })
  }

  const handleDelete = async (id: number, name: string) => {
    if (!confirm(`Are you sure you want to delete "${name}"? This action cannot be undone.`)) {
      return
    }

    await handleEntityDelete(
      { id, name },
      {
        apiEndpoint: '/api/media',
        entityName: 'media file',
      },
      {
        onStart: () => setDeletingId(id),
        onSuccess: () => {
          router.refresh()
          setDeletingId(null)
        },
        onError: () => setDeletingId(null),
      },
    )
  }

  return (
    <div>
      <AssetGridToolbar
        count={filteredMedia.length}
        label="Media Files"
        searchLabel="Search media files"
        onSearchChange={setSearchQuery}
      />
      <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={isUploading}
          className="relative flex min-h-72 flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-background p-7 text-center transition-colors hover:bg-accent/50 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <div className="flex size-28 items-center justify-center rounded-full border border-border bg-muted">
            {isUploading ? (
              <Upload className="size-10 animate-pulse text-muted-foreground" />
            ) : (
              <Plus className="size-10 text-muted-foreground" />
            )}
          </div>
          <div className="mt-6">
            <p className="text-xl font-medium text-primary">
              {isUploading ? 'Uploading…' : '+ Add new'}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">JPG, PNG, or WebP · Max 10 MB</p>
          </div>
        </button>
        {filteredMedia.map((file) => (
          <AssetCard
            key={file.id}
            asset={{
              id: file.id,
              name: file.filename || 'Unnamed file',
              filename: file.filename,
              previewImage: file.url
                ? { url: file.url, thumbnailURL: file.thumbnailURL || undefined }
                : null,
              filesize: file.filesize,
              width: file.width,
              height: file.height,
              updatedAt: file.updatedAt,
            }}
            variant="media"
            assetType="media"
            onDelete={handleDelete}
            isDeleting={deletingId === file.id}
          />
        ))}
      </div>
      <input
        ref={fileInputRef}
        type="file"
        accept={ACCEPTED_MEDIA_TYPES.join(',')}
        className="hidden"
        onChange={handleFileChange}
      />
      {uploadError && <p className="mt-4 text-sm text-destructive">{uploadError}</p>}
      {media.length === 0 && (
        <p className="mt-6 text-sm text-muted-foreground">
          Upload media files to use in your templates and events.
        </p>
      )}
    </div>
  )
}
