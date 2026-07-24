'use client'

import { useEffect, useState } from 'react'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Button } from '@/components/ui/button'
import { EventForm } from './create/EventForm'

interface OrgOption {
  id: number
  name: string
}

interface CreateEventFormDrawerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  organizations: OrgOption[]
  onCreated: (event: { id: string }) => void
}

export function CreateEventFormDrawer({
  open,
  onOpenChange,
  organizations,
  onCreated,
}: CreateEventFormDrawerProps) {
  const [formKey, setFormKey] = useState(0)
  const [isPending, setIsPending] = useState(false)

  useEffect(() => {
    if (open) {
      setFormKey((k) => k + 1)
      setIsPending(false)
    }
  }, [open])

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex flex-col gap-0 p-0 sm:max-w-lg"
        showCloseButton={false}
      >
        <SheetHeader className="flex-row items-center justify-between gap-4 space-y-0 border-b px-6 py-4">
          <SheetTitle>New Event</SheetTitle>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button type="submit" form="event-form" size="sm" disabled={isPending}>
              {isPending ? 'Creating…' : 'Create event'}
            </Button>
          </div>
        </SheetHeader>
        <ScrollArea className="min-h-0 flex-1">
          <div className="px-6 py-6">
            <EventForm
              key={formKey}
              mode="create"
              organizations={organizations}
              onCreated={(event) => {
                onOpenChange(false)
                onCreated(event)
              }}
              onCancel={() => onOpenChange(false)}
              onPendingChange={setIsPending}
            />
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  )
}
