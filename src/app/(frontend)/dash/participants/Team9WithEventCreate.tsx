'use client'

import { useCallback, useState } from 'react'
import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import { Plus } from 'lucide-react'
import { Team9 } from '@/components/team9'
import { CreateEventDrawer } from './CreateEventDrawer'
import { ScrollableTabsList } from '@/components/shadcnblocks/scrollable-tabslist'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { cn } from '@/lib/utils'
import type { QuickViewItem } from '@/app/(frontend)/dash/components/QuickViewDrawer'

interface Member {
  name: string
  image: string
  role: string
  detailHref?: string
  detailItem?: QuickViewItem
  categories: string
  roleId?: number | null
}

interface EventOption {
  id: string
  name: string
}

interface Team9WithEventCreateProps {
  categories: string[]
  members: Member[]
  title?: string
  description?: string
  headerAction?: React.ReactNode
  organizationId?: string | null
  organizationNumericId?: number | null
  eventId?: string
  events?: EventOption[]
}

const CREATE_EVENT_TAB = '__create_event__'

export function Team9WithEventCreate({
  organizationNumericId,
  eventId,
  events = [],
  ...props
}: Team9WithEventCreateProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const [drawerOpen, setDrawerOpen] = useState(false)
  const [pendingOnCreated, setPendingOnCreated] = useState<
    ((item: { name: string; id: number }) => void) | null
  >(null)
  const [extraEvents, setExtraEvents] = useState<EventOption[]>([])

  const allEvents = [...events, ...extraEvents.filter((e) => !events.some((ev) => ev.id === e.id))]

  const selectedEventId = eventId ?? (allEvents[0]?.id ?? '')

  const handleEventTabChange = (value: string) => {
    if (value === CREATE_EVENT_TAB) {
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

  const navigateToEvent = (id: string) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set('eventId', id)
    router.push(`${pathname}?${params.toString()}`)
  }

  const handleCreateTab = useCallback(
    (onCreated: (item: { name: string; id: number }) => void) => {
      setPendingOnCreated(() => onCreated)
      setDrawerOpen(true)
    },
    [],
  )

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
                {allEvents.map((event) => (
                  <TabsTrigger
                    key={event.id}
                    value={event.id}
                    className="relative flex flex-col items-center gap-2 overflow-visible whitespace-nowrap !shadow-none data-[state=active]:text-foreground"
                  >
                    {event.name}
                    <span
                      className={cn(
                        'absolute -bottom-1 h-0.5 w-full bg-primary opacity-0',
                        selectedEventId === event.id && 'opacity-100',
                      )}
                    />
                  </TabsTrigger>
                ))}
                <TabsTrigger
                  value={CREATE_EVENT_TAB}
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

      <Team9 {...props} eventId={selectedEventId} onCreateTab={handleCreateTab} />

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
