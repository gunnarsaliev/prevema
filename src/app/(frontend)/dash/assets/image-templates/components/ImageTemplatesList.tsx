'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Plus } from 'lucide-react'
import { handleEntityDelete } from '@/lib/entity-actions'
import { AssetCard } from '@/components/shared/AssetCard'
import { AssetGridToolbar } from '../../components/AssetGridToolbar'

type ImageTemplate = {
  id: number
  name: string
  isActive?: boolean
  isPublic?: boolean
  isPremium?: boolean
  width: number
  height: number
  updatedAt: string
  previewImage?: {
    url?: string
    thumbnailURL?: string
  }
  organization?: {
    name?: string
  }
}

interface ImageTemplatesListProps {
  templates: ImageTemplate[]
}

export function ImageTemplatesList({ templates }: ImageTemplatesListProps) {
  const router = useRouter()
  const [deletingId, setDeletingId] = useState<number | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const filteredTemplates = templates.filter((template) =>
    template.name.toLowerCase().includes(searchQuery.toLowerCase()),
  )

  const handleDelete = async (id: number, name: string) => {
    if (!confirm(`Are you sure you want to delete "${name}"? This action cannot be undone.`)) {
      return
    }

    await handleEntityDelete(
      { id, name },
      {
        apiEndpoint: '/api/image-templates',
        entityName: 'image template',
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
        count={filteredTemplates.length}
        label="Image Templates"
        searchLabel="Search image templates"
        onSearchChange={setSearchQuery}
      />
      <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        <Link
          href="/dash/image-generator"
          className="relative flex min-h-72 flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-background p-7 text-center transition-colors hover:bg-accent/50"
        >
          <div className="flex size-28 items-center justify-center rounded-full border border-border bg-muted">
            <Plus className="size-10 text-muted-foreground" />
          </div>
          <div className="mt-6">
            <p className="text-xl font-medium text-primary">+ Add new</p>
            <p className="mt-1 text-sm text-muted-foreground">Image template</p>
          </div>
        </Link>
        {filteredTemplates.map((template) => (
          <AssetCard
            key={template.id}
            asset={template}
            variant="manage"
            assetType="image-template"
            onDelete={handleDelete}
            isDeleting={deletingId === template.id}
            editUrl={`/dash/assets/image-templates/${template.id}/edit`}
            duplicateUrl={`/dash/assets/image-templates/create?clone=${template.id}`}
          />
        ))}
      </div>
    </div>
  )
}
