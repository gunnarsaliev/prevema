'use client'

import { useState } from 'react'
import { MoreHorizontal } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/catalyst/badge'
import { QuickViewDrawer } from '../components/QuickViewDrawer'
import type { QuickViewItem, BadgeColor } from '../components/QuickViewDrawer'
import type { CatalystEvent } from './data'

interface EventCardProps {
  event: CatalystEvent
  detailItem: QuickViewItem
  onDelete: (event: CatalystEvent) => void
}

function statusColor(status: CatalystEvent['status']): BadgeColor {
  switch (status) {
    case 'open':
      return 'green'
    case 'planning':
      return 'amber'
    case 'archived':
      return 'zinc'
    default:
      return 'red'
  }
}

export function EventCard({ event, detailItem, onDelete }: EventCardProps) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <div className="relative flex flex-col overflow-hidden rounded-2xl border border-border bg-background">
        <Button
          variant="ghost"
          size="icon"
          className="absolute top-3 right-3 z-10 size-8 bg-background/80 text-muted-foreground backdrop-blur-sm hover:bg-background"
          aria-label="View details"
          onClick={() => setOpen(true)}
        >
          <MoreHorizontal className="size-4" />
        </Button>
        {event.imgUrl ? (
          <img
            src={event.imgUrl}
            alt={event.name}
            className="aspect-video w-full object-cover"
          />
        ) : (
          <div className="flex aspect-video w-full items-center justify-center bg-muted text-3xl font-medium text-muted-foreground">
            {event.name.charAt(0).toUpperCase()}
          </div>
        )}
        <div className="flex flex-col gap-1 p-6 text-center">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="text-xl font-medium text-primary hover:underline"
          >
            {event.name}
          </button>
          <p className="text-sm text-muted-foreground">
            {event.date}
            {event.location && ` · ${event.location}`}
          </p>
          <Badge color={statusColor(event.status)} className="mx-auto mt-1">
            {event.status.charAt(0).toUpperCase() + event.status.slice(1)}
          </Badge>
        </div>
      </div>
      <QuickViewDrawer
        item={open ? detailItem : null}
        onClose={() => setOpen(false)}
        onDelete={() => onDelete(event)}
      />
    </>
  )
}
