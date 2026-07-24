import { Suspense } from 'react'
import { headers as getHeaders } from 'next/headers'
import { redirect } from 'next/navigation'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { getCachedUserOrgIds } from '@/lib/cached-queries'
import { getTwDashEvents, mapEventToCatalyst } from './data'
import { EventsGrid } from './EventsGrid'
import { EventCardsSkeleton } from './EventCardsSkeleton'
import type { Metadata } from 'next'
import { EventsPageShell } from './EventsPageShell'

export const metadata: Metadata = {
  title: 'Events',
}

async function EventsData({
  userId,
  organizationIds,
  organizations,
}: {
  userId: number
  organizationIds: number[]
  organizations: { id: number; name: string }[]
}) {
  const rawEvents = await getTwDashEvents(userId, organizationIds)
  const events = rawEvents.map(mapEventToCatalyst)
  return <EventsGrid events={events} organizations={organizations} />
}

export default async function Events() {
  const headers = await getHeaders()
  const payload = await getPayload({ config: await config })
  const { user } = await payload.auth({ headers })

  if (!user) redirect('/admin/login')

  const userId = typeof user.id === 'number' ? user.id : Number(user.id)
  const organizationIds = await getCachedUserOrgIds(userId)

  const { docs: orgs } = await payload.find({
    collection: 'organizations',
    where: { id: { in: organizationIds } },
    depth: 0,
    limit: 100,
    select: { name: true },
  })
  const organizations = orgs.map((o) => ({ id: o.id, name: o.name }))

  return (
    <EventsPageShell
      title="Events"
      description="Browse and manage all your events."
      tooltip="All events across your organization"
    >
      <Suspense fallback={<EventCardsSkeleton />}>
        <EventsData userId={userId} organizationIds={organizationIds} organizations={organizations} />
      </Suspense>
    </EventsPageShell>
  )
}
