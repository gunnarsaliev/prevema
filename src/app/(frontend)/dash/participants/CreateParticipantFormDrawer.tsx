'use client'

import { useEffect, useState } from 'react'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Button } from '@/components/ui/button'
import { ParticipantForm } from './create/ParticipantForm'

interface EventOption {
  id: number
  name: string
}

interface RoleOption {
  id: number
  name: string
}

interface CreateParticipantFormDrawerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  eventId?: number
  eventName?: string
  events?: EventOption[]
  participantRoles: RoleOption[]
  onCreated: (participant: { id: string }) => void
}

export function CreateParticipantFormDrawer({
  open,
  onOpenChange,
  eventId,
  eventName,
  events,
  participantRoles,
  onCreated,
}: CreateParticipantFormDrawerProps) {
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
          <SheetTitle>New Participant</SheetTitle>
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
            <Button type="submit" form="participant-form" size="sm" disabled={isPending}>
              {isPending ? 'Creating…' : 'Create participant'}
            </Button>
          </div>
        </SheetHeader>
        <ScrollArea className="min-h-0 flex-1">
          <div className="px-6 py-6">
            <ParticipantForm
              key={formKey}
              mode="create"
              eventId={eventId}
              eventName={eventName}
              events={events}
              participantRoles={participantRoles}
              onCreated={(participant) => {
                onOpenChange(false)
                onCreated(participant)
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
