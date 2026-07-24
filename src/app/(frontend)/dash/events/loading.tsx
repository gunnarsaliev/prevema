import { EventsPageShell } from './EventsPageShell'
import { EventCardsSkeleton } from './EventCardsSkeleton'

export default function Loading() {
  return (
    <EventsPageShell
      title="Events"
      description="Browse and manage all your events."
      tooltip="All events across your organization"
    >
      <EventCardsSkeleton />
    </EventsPageShell>
  )
}
