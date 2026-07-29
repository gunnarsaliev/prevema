'use client'

import { useState } from 'react'
import { MoreHorizontal } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { QuickViewDrawer } from '../components/QuickViewDrawer'
import type { QuickViewItem } from '../components/QuickViewDrawer'
import type { CatalystEvent } from './data'

interface EventCardProps {
  event: CatalystEvent
  detailItem: QuickViewItem
  onDelete: (event: CatalystEvent) => void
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
          <button type="button" onClick={() => setOpen(true)} className="cursor-pointer">
            <img src={event.imgUrl} alt={event.name} className="aspect-video w-full object-cover" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="flex aspect-video w-full items-center justify-center bg-muted text-3xl font-medium text-muted-foreground cursor-pointer"
          >
            {event.name.charAt(0).toUpperCase()}
          </button>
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
