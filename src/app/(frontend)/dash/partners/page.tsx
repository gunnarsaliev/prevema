import { Suspense } from 'react'
import { headers as getHeaders } from 'next/headers'
import { redirect } from 'next/navigation'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { getCachedUserOrgIds } from '@/lib/cached-queries'
import { getTwDashPartners } from './data'
import { getTwDashEvents } from '../events/data'
import { PartnersShell, PartnersDataTable, PartnersTableSkeleton } from './PartnersTable'
import { PageHeader } from '@/components/layout/page-header'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'All Partners',
}

// Server component that fetches partners and renders the data table.
// Placed inside a <Suspense> boundary so the shell (event select) renders
// immediately while this component is streaming in.
async function PartnersContent({
  userId,
  organizationIds,
  eventId,
  events,
}: {
  userId: number
  organizationIds: number[]
  eventId?: string
  events: { id: string; name: string }[]
}) {
  const partners = await getTwDashPartners(userId, organizationIds, eventId)

  return (
    <PartnersDataTable
      partners={partners}
      events={events}
      selectedEventId={eventId}
    />
  )
}

export default async function AllPartnersPage({
  searchParams,
}: {
  searchParams: Promise<{ eventId?: string }>
}) {
  const { eventId } = await searchParams

  const headers = await getHeaders()
  const payload = await getPayload({ config: await config })
  const { user } = await payload.auth({ headers })

  if (!user) redirect('/admin/login')

  const userId = typeof user.id === 'number' ? user.id : Number(user.id)
  const organizationIds = await getCachedUserOrgIds(userId)

  // Fetch events outside Suspense — they load fast and are needed for the
  // shell (event select) which must render immediately.
  const rawEvents = await getTwDashEvents(userId, organizationIds)
  const events = rawEvents.map((e) => ({ id: String(e.id), name: e.name }))

  return (
    <>
      <PageHeader
        title="All Partners"
        description="Manage partners across all events."
        tooltip="All partners across events"
      />
      <PartnersShell events={events} selectedEventId={eventId}>
        <Suspense key={eventId ?? 'all'} fallback={<PartnersTableSkeleton />}>
          <PartnersContent
            userId={userId}
            organizationIds={organizationIds}
            eventId={eventId}
            events={events}
          />
        </Suspense>
      </PartnersShell>
    </>
  )
}
