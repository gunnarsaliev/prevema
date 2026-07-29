'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Plus } from 'lucide-react'
import { Button as CatalystButton } from '@/components/catalyst/button'
import { Alert, AlertActions, AlertDescription, AlertTitle } from '@/components/catalyst/alert'
import {
  CalendarIcon,
  ClockIcon,
  MapPinIcon,
  GlobeAltIcon,
  BuildingOffice2Icon,
} from '@heroicons/react/16/solid'
import type { QuickViewItem, QuickViewAvatarGroup, BadgeColor } from '../components/QuickViewDrawer'
import type { CatalystEvent } from './data'
import { EventCard } from './EventCard'
import { deleteEvent } from './create/actions'
import { CreateEventFormDrawer } from './CreateEventFormDrawer'
import { useEventsSearchQuery } from './EventsPageShell'

function statusBadgeColor(status: CatalystEvent['status']): BadgeColor {
  switch (status) {
    case 'open':
      return 'lime'
    case 'planning':
      return 'yellow'
    case 'archived':
      return 'zinc'
    default:
      return 'red'
  }
}

function eventToItem(event: CatalystEvent): QuickViewItem {
  const fields: QuickViewItem['fields'] = []
  if (event.date) {
    const text =
      event.endDate && event.endDate !== event.date
        ? `${event.date} → ${event.endDate}`
        : event.date
    fields.push({
      icon: <CalendarIcon className="size-4 fill-zinc-400 dark:fill-zinc-500" />,
      text,
    })
  }
  if (event.timezone)
    fields.push({
      icon: <ClockIcon className="size-4 fill-zinc-400 dark:fill-zinc-500" />,
      text: event.timezone,
    })
  if (event.location)
    fields.push({
      icon: <MapPinIcon className="size-4 fill-zinc-400 dark:fill-zinc-500" />,
      text: event.location,
    })

  const sections: QuickViewItem['sections'] = []
  if (event.description) sections.push({ title: 'About', content: event.description })
  if (event.why) sections.push({ title: 'Why', content: event.why })
  if (event.what) sections.push({ title: 'What', content: event.what })
  if (event.who) sections.push({ title: 'Who', content: event.who })

  const badges: NonNullable<QuickViewItem['badges']> = [
    {
      label: event.status.charAt(0).toUpperCase() + event.status.slice(1),
      color: statusBadgeColor(event.status),
    },
  ]
  if (event.eventType) {
    badges.push({
      label: event.eventType,
      color: 'blue',
      icon:
        event.eventType === 'online' ? (
          <GlobeAltIcon className="size-3" />
        ) : (
          <BuildingOffice2Icon className="size-3" />
        ),
    })
  }

  const avatarGroups: QuickViewAvatarGroup[] = [
    {
      label: 'Participants',
      avatars: event.participants?.avatars ?? [],
      total: event.participants?.total ?? 0,
      viewMoreHref:
        event.participants && event.participants.total > 0
          ? `/dash/events/${event.id}/participants`
          : undefined,
      emptyHref: `/dash/events/${event.id}/participants`,
    },
    {
      label: 'Partners',
      avatars: event.partners?.avatars ?? [],
      total: event.partners?.total ?? 0,
      viewMoreHref:
        event.partners && event.partners.total > 0
          ? `/dash/events/${event.id}/partners`
          : undefined,
      emptyHref: `/dash/events/${event.id}/partners`,
    },
    {
      label: 'Participant Roles',
      avatars: [],
      total: event.participantRolesCount ?? 0,
      viewMoreHref:
        (event.participantRolesCount ?? 0) > 0
          ? `/dash/events/${event.id}/participant-roles`
          : undefined,
      emptyHref: `/dash/events/${event.id}/participant-roles`,
    },
    {
      label: 'Partner Types',
      avatars: [],
      total: event.partnerTypesCount ?? 0,
      viewMoreHref:
        (event.partnerTypesCount ?? 0) > 0 ? `/dash/events/${event.id}/partner-types` : undefined,
      emptyHref: `/dash/events/${event.id}/partner-types`,
    },
  ]

  return {
    id: event.id,
    title: event.name,
    subtitle: event.theme,
    imageUrl: event.imgUrl,
    imageFit: 'cover',
    layout: 'image-first',
    badges,
    fields,
    sections,
    avatarGroups,
    detailHref: event.url,
    editHref: `/dash/events/${event.id}/edit`,
  }
}

interface OrgOption {
  id: number
  name: string
}

export function EventsGrid({
  events,
  organizations,
}: {
  events: CatalystEvent[]
  organizations: OrgOption[]
}) {
  const router = useRouter()
  const searchQuery = useEventsSearchQuery()
  const [toDelete, setToDelete] = useState<CatalystEvent | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [createOpen, setCreateOpen] = useState(false)

  const filteredEvents = events.filter((event) =>
    event.name.toLowerCase().includes(searchQuery.toLowerCase()),
  )

  async function handleDelete() {
    if (!toDelete) return
    setDeleting(true)
    const result = await deleteEvent(toDelete.id)
    setDeleting(false)
    if (result.success) {
      setToDelete(null)
      router.refresh()
    }
  }

  return (
    <>
      <div className="mt-6 text-sm text-muted-foreground">{filteredEvents.length} Events</div>
      <div className="mt-4 grid gap-8 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="relative flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-background p-7 text-center transition-colors hover:bg-accent/50"
        >
          <div className="flex size-28 items-center justify-center rounded-full border border-border bg-muted">
            <Plus className="size-10 text-muted-foreground" />
          </div>
          <div className="mt-6">
            <p className="text-xl font-medium text-primary">Add new event</p>
          </div>
        </button>
        {filteredEvents.map((event) => (
          <EventCard
            key={event.id}
            event={event}
            detailItem={eventToItem(event)}
            onDelete={setToDelete}
          />
        ))}
      </div>

      <Alert open={toDelete !== null} onClose={() => setToDelete(null)}>
        <AlertTitle>Delete event?</AlertTitle>
        <AlertDescription>This action cannot be undone.</AlertDescription>
        <AlertActions>
          <CatalystButton plain onClick={() => setToDelete(null)} disabled={deleting}>
            Cancel
          </CatalystButton>
          <CatalystButton color="red" onClick={handleDelete} disabled={deleting}>
            {deleting ? 'Deleting…' : 'Delete event'}
          </CatalystButton>
        </AlertActions>
      </Alert>

      <CreateEventFormDrawer
        open={createOpen}
        onOpenChange={setCreateOpen}
        organizations={organizations}
        onCreated={() => router.refresh()}
      />
    </>
  )
}
