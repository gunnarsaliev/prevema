'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Plus } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { participantRoleToItem } from './columns'
import type { ParticipantRole } from '@/payload-types'
import PageHeader from '../../../components/page-header'
import { CreateParticipantRoleDrawer } from '../../../participants/create/CreateParticipantRoleDrawer'
import { ParticipantRoleCard } from './ParticipantRoleCard'

const PAGE_SIZE = 8

export function ParticipantRolesTable({
  participantRoles,
  eventId,
}: {
  participantRoles: ParticipantRole[]
  eventId: string
}) {
  const router = useRouter()
  const [createOpen, setCreateOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [pageIndex, setPageIndex] = useState(0)

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) return participantRoles
    return participantRoles.filter((role) => role.name.toLowerCase().includes(query))
  }, [participantRoles, search])

  const pageCount = Math.max(Math.ceil(filtered.length / PAGE_SIZE), 1)
  const pageItems = filtered.slice(pageIndex * PAGE_SIZE, (pageIndex + 1) * PAGE_SIZE)

  function handleSearch(value: string) {
    setSearch(value)
    setPageIndex(0)
  }

  return (
    <>
      <PageHeader
        title="Participant Roles"
        toolbar={
          <div className="flex flex-col gap-3 py-2 sm:flex-row sm:items-center">
            <Input
              placeholder="Filter by name…"
              value={search}
              onChange={(e) => handleSearch(e.target.value)}
              className="w-full sm:max-w-xs"
            />
            <span className="text-sm text-muted-foreground sm:ml-auto">
              {filtered.length} participant role{filtered.length !== 1 ? 's' : ''}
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
              <p className="text-xl font-medium text-primary">Add new participant role</p>
            </div>
          </button>
          {pageItems.map((role) => (
            <ParticipantRoleCard
              key={role.id}
              role={role}
              detailItem={participantRoleToItem(role)}
            />
          ))}
        </div>
        {pageItems.length === 0 && (
          <div className="py-12 text-center text-muted-foreground">No participant roles found.</div>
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

      <CreateParticipantRoleDrawer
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
