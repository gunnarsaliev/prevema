'use client'

import { useState, useTransition, useEffect } from 'react'
import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Plus, Users } from 'lucide-react'
import { CreateEventDrawer } from './CreateEventDrawer'
import { ScrollableTabsList } from '@/components/shadcnblocks/scrollable-tabslist'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { cn } from '@/lib/utils'

interface EventOption {
  id: string
  name: string
}

interface RoleOption {
  id: string
  name: string
}

interface EventTabsShellProps {
  eventId?: string
  events?: EventOption[]
  roles?: RoleOption[]
  selectedRoleId?: string
  organizationNumericId?: number | null
  children: React.ReactNode
}

/** Renders the event tabs immediately; children (the participant grid) can suspend independently. */
export function EventTabsShell({
  eventId,
  events = [],
  organizationNumericId,
  children,
}: EventTabsShellProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const [drawerOpen, setDrawerOpen] = useState(false)
  const [pendingOnCreated, setPendingOnCreated] = useState<
    ((item: { name: string; id: number }) => void) | null
  >(null)
  const [extraEvents, setExtraEvents] = useState<EventOption[]>([])
  const [optimisticEventId, setOptimisticEventId] = useState<string | null>(null)
  const [, startTransition] = useTransition()

  const ALL_EVENTS = '__all_events__'

  const allEvents = [...events, ...extraEvents.filter((e) => !events.some((ev) => ev.id === e.id))]
  const selectedEventId = optimisticEventId ?? eventId ?? ALL_EVENTS
  const activeEvent =
    selectedEventId !== ALL_EVENTS ? allEvents.find((e) => e.id === selectedEventId) : undefined

  useEffect(() => {
    if (optimisticEventId && optimisticEventId === (eventId ?? ALL_EVENTS)) {
      setOptimisticEventId(null)
    }
  }, [eventId, optimisticEventId])

  const navigateToEvent = (id: string) => {
    const params = new URLSearchParams(searchParams.toString())
    if (id === ALL_EVENTS) {
      params.delete('eventId')
    } else {
      params.set('eventId', id)
    }
    params.delete('roleId')
    setOptimisticEventId(id)
    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`)
    })
  }

  const handleEventTabChange = (value: string) => {
    if (value === '__create_event__') {
      setPendingOnCreated(() => (item: { name: string; id: number }) => {
        const newEvent = { id: String(item.id), name: item.name }
        setExtraEvents((prev) => [...prev, newEvent])
        navigateToEvent(String(item.id))
      })
      setDrawerOpen(true)
      return
    }
    navigateToEvent(value)
  }

  return (
    <>
      {allEvents.length > 0 && (
        <div className="container -mx-0 mb-2 border-b">
          <Tabs
            value={selectedEventId}
            onValueChange={handleEventTabChange}
            className="-mx-8 overflow-x-auto px-8"
          >
            <ScrollableTabsList className="rounded-none">
              <TabsList className="flex h-auto justify-start gap-4 overflow-y-hidden bg-background md:flex-wrap">
                <TabsTrigger
                  key={ALL_EVENTS}
                  value={ALL_EVENTS}
                  className="relative flex flex-col items-center gap-2 overflow-visible whitespace-nowrap !shadow-none data-[state=active]:text-foreground"
                >
                  All events
                  <span
                    className={cn(
                      'absolute -bottom-1 h-0.5 w-full bg-primary opacity-0',
                      selectedEventId === ALL_EVENTS && 'opacity-100',
                    )}
                  />
                </TabsTrigger>
                {allEvents.map((event) => (
                  <TabsTrigger
                    key={event.id}
                    value={event.id}
                    className="relative flex flex-col items-center gap-2 overflow-visible whitespace-nowrap !shadow-none data-[state=active]:text-foreground"
                  >
                    <span className="flex items-center gap-1.5">
                      {event.name}
                      <Link
                        href={`/dash/events/${event.id}/participants`}
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={(e) => e.stopPropagation()}
                        className="rounded p-0.5 opacity-40 hover:opacity-100 hover:bg-muted transition-opacity"
                        title="Manage participants for this event"
                      >
                        <Users className="size-3" />
                      </Link>
                    </span>
                    <span
                      className={cn(
                        'absolute -bottom-1 h-0.5 w-full bg-primary opacity-0',
                        selectedEventId === event.id && 'opacity-100',
                      )}
                    />
                  </TabsTrigger>
                ))}
                <TabsTrigger
                  value="__create_event__"
                  className="relative flex flex-col items-center gap-2 overflow-visible whitespace-nowrap !shadow-none data-[state=active]:text-foreground"
                >
                  <span className="flex items-center gap-1">
                    <Plus className="size-3.5" />
                    New event
                  </span>
                  <span className="absolute -bottom-1 h-0.5 w-full bg-primary opacity-0" />
                </TabsTrigger>
              </TabsList>
            </ScrollableTabsList>
          </Tabs>
        </div>
      )}

      {children}

      <CreateEventDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        organizationId={organizationNumericId ?? null}
        onCreated={(event) => {
          pendingOnCreated?.(event)
          setPendingOnCreated(null)
          setDrawerOpen(false)
        }}
      />
    </>
  )
}
