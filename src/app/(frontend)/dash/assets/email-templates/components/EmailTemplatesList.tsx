'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Plus } from 'lucide-react'
import { handleEntityDelete } from '@/lib/entity-actions'
import { AssetCard } from '@/components/shared/AssetCard'
import { AssetGridToolbar } from '../../components/AssetGridToolbar'

type EmailTemplate = {
  id: number
  name: string
  subject: string
  description?: string | null
  isActive?: boolean
  isPublic?: boolean
  isPremium?: boolean
  automationTriggers?: {
    triggerEvent?: string | null
  }
  updatedAt: string
}

interface EmailTemplatesListProps {
  templates: EmailTemplate[]
}

export function EmailTemplatesList({ templates }: EmailTemplatesListProps) {
  const router = useRouter()
  const [deletingId, setDeletingId] = useState<number | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const normalizedQuery = searchQuery.toLowerCase()
  const filteredTemplates = templates.filter(
    (template) =>
      template.name.toLowerCase().includes(normalizedQuery) ||
      template.subject.toLowerCase().includes(normalizedQuery),
  )

  const handleDelete = async (id: number, name: string) => {
    if (!confirm(`Are you sure you want to delete "${name}"? This action cannot be undone.`)) {
      return
    }

    await handleEntityDelete(
      { id, name },
      {
        apiEndpoint: '/api/email-templates',
        entityName: 'email template',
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
        label="Email Templates"
        searchLabel="Search email templates"
        onSearchChange={setSearchQuery}
      />
      <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        <Link
          href="/dash/assets/email-templates/create"
          className="relative flex min-h-72 flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-background p-7 text-center transition-colors hover:bg-accent/50"
        >
          <div className="flex size-28 items-center justify-center rounded-full border border-border bg-muted">
            <Plus className="size-10 text-muted-foreground" />
          </div>
          <div className="mt-6">
            <p className="text-xl font-medium text-primary">+ Add new</p>
            <p className="mt-1 text-sm text-muted-foreground">Email template</p>
          </div>
        </Link>
        {filteredTemplates.map((template) => (
          <AssetCard
            key={template.id}
            asset={template}
            variant="manage"
            assetType="email-template"
            onDelete={handleDelete}
            isDeleting={deletingId === template.id}
            editUrl={`/dash/assets/email-templates/${template.id}/edit`}
            duplicateUrl={`/dash/assets/email-templates/create?clone=${template.id}`}
          />
        ))}
      </div>
    </div>
  )
}
