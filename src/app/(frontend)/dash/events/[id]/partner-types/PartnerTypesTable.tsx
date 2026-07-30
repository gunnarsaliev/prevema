'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Plus } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { partnerTypeToItem } from './columns'
import type { PartnerType } from '@/payload-types'
import PageHeader from '../../../components/page-header'
import { CreatePartnerTypeDrawer } from '../../../partners/create/CreatePartnerTypeDrawer'
import { PartnerTypeCard } from './PartnerTypeCard'

const PAGE_SIZE = 8

export function PartnerTypesTable({
  partnerTypes,
  eventId,
}: {
  partnerTypes: PartnerType[]
  eventId: string
}) {
  const router = useRouter()
  const [createOpen, setCreateOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [pageIndex, setPageIndex] = useState(0)

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) return partnerTypes
    return partnerTypes.filter((pt) => pt.name.toLowerCase().includes(query))
  }, [partnerTypes, search])

  const pageCount = Math.max(Math.ceil(filtered.length / PAGE_SIZE), 1)
  const pageItems = filtered.slice(pageIndex * PAGE_SIZE, (pageIndex + 1) * PAGE_SIZE)

  function handleSearch(value: string) {
    setSearch(value)
    setPageIndex(0)
  }

  return (
    <>
      <PageHeader
        title="Partner Types"
        toolbar={
          <div className="flex flex-col gap-3 py-2 sm:flex-row sm:items-center">
            <Input
              placeholder="Filter by name…"
              value={search}
              onChange={(e) => handleSearch(e.target.value)}
              className="w-full sm:max-w-xs"
            />
            <span className="text-sm text-muted-foreground sm:ml-auto">
              {filtered.length} partner type{filtered.length !== 1 ? 's' : ''}
            </span>
          </div>
        }
      />
      <div className="mt-8 space-y-4">
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="relative flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-background p-7 text-center transition-colors hover:bg-accent/50"
          >
            <div className="flex size-28 items-center justify-center rounded-full border border-border bg-muted">
              <Plus className="size-10 text-muted-foreground" />
            </div>
            <div className="mt-6">
              <p className="text-xl font-medium text-primary">Add new partner type</p>
            </div>
          </button>
          {pageItems.map((pt) => (
            <PartnerTypeCard key={pt.id} partnerType={pt} detailItem={partnerTypeToItem(pt)} />
          ))}
        </div>
        {pageItems.length === 0 && (
          <div className="py-12 text-center text-muted-foreground">No partner types found.</div>
        )}

        {filtered.length > PAGE_SIZE && (
          <div className="flex items-center justify-end gap-2">
            <span className="text-sm text-muted-foreground">
              Page {pageIndex + 1} of {pageCount}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPageIndex((p) => Math.max(p - 1, 0))}
              disabled={pageIndex === 0}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPageIndex((p) => Math.min(p + 1, pageCount - 1))}
              disabled={pageIndex >= pageCount - 1}
            >
              Next
            </Button>
          </div>
        )}
      </div>

      <CreatePartnerTypeDrawer
        eventId={Number(eventId)}
        open={createOpen}
        onOpenChange={setCreateOpen}
        onCreated={() => {
          router.refresh()
        }}
      />
    </>
  )
}
