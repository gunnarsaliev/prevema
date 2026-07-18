'use client'

import { useState } from 'react'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { quickCreateEvent } from './create/quickCreateEvent'

interface CreateEventDrawerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  organizationId: number | null
  onCreated: (event: { id: number; name: string }) => void
}

export function CreateEventDrawer({
  open,
  onOpenChange,
  organizationId,
  onCreated,
}: CreateEventDrawerProps) {
  const [name, setName] = useState('')
  const [startDate, setStartDate] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleClose = () => {
    if (isSubmitting) return
    setName('')
    setStartDate('')
    setError(null)
    onOpenChange(false)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !startDate) {
      setError('Name and start date are required.')
      return
    }
    setError(null)
    setIsSubmitting(true)
    try {
      const result = await quickCreateEvent({ name: name.trim(), startDate, organizationId })
      if (!result.success) {
        setError(result.message)
        return
      }
      onCreated(result.event)
      handleClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create event.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Sheet open={open} onOpenChange={(v) => { if (!v) handleClose() }}>
      <SheetContent side="right" className="flex flex-col sm:max-w-md">
        <SheetHeader className="px-6 pt-6">
          <SheetTitle>New Event</SheetTitle>
        </SheetHeader>
        <form onSubmit={handleSubmit} className="flex flex-1 flex-col gap-6 overflow-y-auto px-6 pt-4">
          <div className="space-y-2">
            <Label htmlFor="event-name">Name *</Label>
            <Input
              id="event-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Conference 2025"
              autoFocus
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="event-start">Start date *</Label>
            <Input
              id="event-start"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <div className="mt-auto flex justify-end gap-3 pb-6">
            <Button type="button" variant="outline" onClick={handleClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Creating…' : 'Create'}
            </Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  )
}
