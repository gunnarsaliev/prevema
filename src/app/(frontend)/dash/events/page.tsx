import { Suspense } from 'react'
import { headers as getHeaders } from 'next/headers'
import { redirect } from 'next/navigation'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { getCachedUserOrgIds } from '@/lib/cached-queries'
import { getTwDashEvents, mapEventToCatalyst } from './data'
import type { Media } from '@/payload-types'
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
  const payload = await getPayload({ config: await config })
  const rawEvents = await getTwDashEvents(userId, organizationIds)
  const events = rawEvents.map(mapEventToCatalyst)

  // Fetch participant & partner avatars + roles/types for each event
  const eventIds = rawEvents.map((e) => e.id)
  const [participantsDocs, partnersDocs, rolesDocs, typesDocs] = await Promise.all([
    payload.find({
      collection: 'participants',
      where: { event: { in: eventIds } },
      depth: 1,
      limit: 500,
      select: { event: true, imageUrl: true, name: true },
    }),
    payload.find({
      collection: 'partners',
      where: { event: { in: eventIds } },
      depth: 1,
      limit: 500,
      select: { event: true, companyLogo: true, companyLogoUrl: true, companyName: true },
    }),
    payload.find({
      collection: 'participant-roles',
      where: { event: { in: eventIds } },
      depth: 0,
      limit: 500,
      select: { event: true },
    }),
    payload.find({
      collection: 'partner-types',
      where: { event: { in: eventIds } },
      depth: 0,
      limit: 500,
      select: { event: true },
    }),
  ])

  // Build maps: eventId -> CatalystEventPeople
  const participantsByEvent = new Map<string, { src: string; alt: string }[]>()
  for (const p of participantsDocs.docs) {
    const eid = String(
      typeof p.event === 'object' && p.event !== null ? (p.event as any).id : p.event,
    )
    const img =
      p.imageUrl && typeof p.imageUrl === 'object' ? ((p.imageUrl as Media).url ?? null) : null
    if (!participantsByEvent.has(eid)) participantsByEvent.set(eid, [])
    if (img) participantsByEvent.get(eid)!.push({ src: img, alt: p.name ?? '' })
    else participantsByEvent.get(eid)!.push({ src: '', alt: p.name ?? '' })
  }

  const partnersByEvent = new Map<string, { src: string; alt: string }[]>()
  for (const p of partnersDocs.docs) {
    const eid = String(
      typeof p.event === 'object' && p.event !== null ? (p.event as any).id : p.event,
    )
    const img =
      (p.companyLogo && typeof p.companyLogo === 'object'
        ? ((p.companyLogo as Media).url ?? null)
        : null) ??
      p.companyLogoUrl ??
      null
    if (!partnersByEvent.has(eid)) partnersByEvent.set(eid, [])
    if (img) partnersByEvent.get(eid)!.push({ src: img, alt: p.companyName ?? '' })
    else partnersByEvent.get(eid)!.push({ src: '', alt: p.companyName ?? '' })
  }

  // Build maps: eventId -> count for roles and types
  const rolesByEvent = new Map<string, number>()
  for (const r of rolesDocs.docs) {
    const eid = String(
      typeof r.event === 'object' && r.event !== null ? (r.event as any).id : r.event,
    )
    rolesByEvent.set(eid, (rolesByEvent.get(eid) ?? 0) + 1)
  }

  const typesByEvent = new Map<string, number>()
  for (const t of typesDocs.docs) {
    const eid = String(
      typeof t.event === 'object' && t.event !== null ? (t.event as any).id : t.event,
    )
    typesByEvent.set(eid, (typesByEvent.get(eid) ?? 0) + 1)
  }

  // Enrich events with people data
  for (const event of events) {
    const pList = participantsByEvent.get(event.id)
    if (pList && pList.length > 0) {
      event.participants = {
        avatars: pList.filter((a) => a.src).slice(0, 5),
        total: pList.length,
      }
    }
    const ptList = partnersByEvent.get(event.id)
    if (ptList && ptList.length > 0) {
      event.partners = {
        avatars: ptList.filter((a) => a.src).slice(0, 5),
        total: ptList.length,
      }
    }
    event.participantRolesCount = rolesByEvent.get(event.id) ?? 0
    event.partnerTypesCount = typesByEvent.get(event.id) ?? 0
  }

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
        <EventsData
          userId={userId}
          organizationIds={organizationIds}
          organizations={organizations}
        />
      </Suspense>
    </EventsPageShell>
  )
}
