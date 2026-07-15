'use client'

interface ParticipantsPageActionsProps {
  eventId?: string
}

export function ParticipantsPageActions({ eventId }: ParticipantsPageActionsProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <a
        href="/dash/participant-roles"
        className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium hover:bg-accent hover:text-accent-foreground"
      >
        Manage participant roles
      </a>
      <a
        href={
          eventId ? `/dash/participants/create?eventId=${eventId}` : '/dash/participants/create'
        }
        className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
      >
        New participant
      </a>
    </div>
  )
}
