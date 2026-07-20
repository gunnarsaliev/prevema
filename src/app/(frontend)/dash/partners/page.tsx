import { Suspense } from 'react'
import { headers as getHeaders } from 'next/headers'
import { redirect } from 'next/navigation'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { getCachedUserOrgIds, getCachedPartnerTypes } from '@/lib/cached-queries'
import { getTwDashPartners } from './data'
import { getTwDashEvents } from '../events/data'
import type { Metadata } from 'next'
import { EventTabsShell } from '../participants/Team9WithEventCreate'
import { Team9 } from '@/components/team9'
import { PartnerTypeSelectClient } from './PartnerTypeSelectClient'
import { PartnerCard } from './PartnerCard'
import { PartnerCardsSkeleton } from './PartnerCardsSkeleton'
import { partnerToItem } from './columns'
import { CreatePartnerTypeDrawer } from './create/CreatePartnerTypeDrawer'
import { CreatePartnerDrawer } from './create/CreatePartnerDrawer'
import type { Partner, PartnerType, Media } from '@/payload-types'
import { PageHeader } from '@/components/layout/page-header'

export const metadata: Metadata = {
  title: 'All Partners',
}

function getTypeId(partner: Partner): number | null {
  const type = partner.partnerType
  return typeof type === 'object' && type !== null ? (type as PartnerType).id : Number(type)
}

function getTypeName(partner: Partner): string {
  const type = partner.partnerType
  return typeof type === 'object' && type !== null ? (type as PartnerType).name : String(type)
}

function getLogoUrl(partner: Partner): string | null {
  const logo = partner.companyLogo
  if (typeof logo === 'object' && logo !== null && 'url' in logo) {
    return (logo as Media).url ?? partner.companyLogoUrl ?? null
  }
  return partner.companyLogoUrl ?? null
}

async function PartnerCards({
  userId,
  organizationIds,
  eventId,
  typeId,
}: {
  userId: number
  organizationIds: number[]
  eventId?: string
  typeId?: string
}) {
  const partners = await getTwDashPartners(userId, organizationIds, eventId)

  const filtered = typeId
    ? partners.filter((p) => String(getTypeId(p)) === typeId)
    : partners

  return (
    <>
      {filtered.map((partner) => (
        <PartnerCard
          key={partner.id}
          name={partner.companyName}
          image={getLogoUrl(partner)}
          typeName={getTypeName(partner)}
          detailHref={`/dash/partners/${partner.id}`}
          detailItem={partnerToItem(partner)}
        />
      ))}
    </>
  )
}

export default async function AllPartnersPage({
  searchParams,
}: {
  searchParams: Promise<{ eventId?: string; typeId?: string }>
}) {
  const { eventId, typeId } = await searchParams

  const headers = await getHeaders()
  const payload = await getPayload({ config: await config })
  const { user } = await payload.auth({ headers })
  if (!user) redirect('/admin/login')

  const userId = typeof user.id === 'number' ? user.id : Number(user.id)
  const organizationIds = await getCachedUserOrgIds(userId)

  const [partnerTypes, events] = await Promise.all([
    getCachedPartnerTypes(organizationIds),
    getTwDashEvents(userId, organizationIds),
  ])

  const types = partnerTypes.map((t) => ({ id: String(t.id), name: (t as PartnerType).name }))

  return (
    <>
      <PageHeader
        title="All Partners"
        description="Browse partners grouped by their type."
        tooltip="All partners across events"
      />
      <EventTabsShell
        eventId={eventId}
        events={events.map((e) => ({ id: String(e.id), name: e.name }))}
        organizationNumericId={organizationIds[0] ?? null}
      >
        <Team9
          categories={[]}
          members={[]}
          eventId={eventId}
          itemLabel="partner"
          hideCategories
          toolbar={
            types.length > 0 ? (
              <PartnerTypeSelectClient types={types} selectedTypeId={typeId} />
            ) : undefined
          }
          cardSlot={
            <Suspense key={`${eventId}-${typeId}`} fallback={<PartnerCardsSkeleton />}>
              <PartnerCards
                userId={userId}
                organizationIds={organizationIds}
                eventId={eventId}
                typeId={typeId}
              />
            </Suspense>
          }
          renderCreateCategoryDrawer={(ctx) => (
            <CreatePartnerTypeDrawer
              eventId={ctx.eventId ? Number(ctx.eventId) : undefined}
              open={ctx.open}
              onOpenChange={ctx.onOpenChange}
              onCreated={ctx.onCreated}
            />
          )}
          renderCreateItemDrawer={(ctx) =>
            ctx.eventId && ctx.categoryId != null ? (
              <CreatePartnerDrawer
                open={ctx.open}
                onOpenChange={ctx.onOpenChange}
                eventId={Number(ctx.eventId)}
                partnerTypeId={ctx.categoryId}
                partnerTypeName={ctx.categoryName}
                onSubmitting={ctx.onSubmitting}
                onCreated={ctx.onCreated}
              />
            ) : null
          }
        />
      </EventTabsShell>
    </>
  )
}
