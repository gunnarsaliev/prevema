import { Suspense } from 'react'
import { headers as getHeaders } from 'next/headers'
import { redirect } from 'next/navigation'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { getCachedUserOrgIds, getCachedParticipantRoles } from '@/lib/cached-queries'
import { getTwDashParticipants } from './data'
import { getTwDashEvents } from '../events/data'
import type { Metadata } from 'next'
import { EventTabsShell } from './Team9WithEventCreate'
import { Team9 } from '@/components/team9'
import { RoleSelectClient } from './RoleSelectClient'
import type { Participant, ParticipantRole, Media } from '@/payload-types'
import type { QuickViewItem, BadgeColor } from '@/app/(frontend)/dash/components/QuickViewDrawer'
import { Mail, Phone, MapPin, Building2, Briefcase, Globe, Calendar } from 'lucide-react'
import { PageHeader } from '@/components/layout/page-header'
import { ParticipantCardsSkeleton } from './ParticipantsGridSkeleton'
import { MemberCard } from './MemberCard'
import { CreateParticipantRoleDrawer } from './create/CreateParticipantRoleDrawer'
import { CreateParticipantDrawer } from './create/CreateParticipantDrawer'

export const metadata: Metadata = {
  title: 'All Participants',
}

const FALLBACK_AVATAR = 'https://deifkwefumgah.cloudfront.net/shadcnblocks/block/avatar-1.webp'

function getRoleId(participant: Participant): number | null {
  const role = participant.participantRole
  return typeof role === 'object' && role !== null ? (role as ParticipantRole).id : Number(role)
}

function getImageUrl(participant: Participant): string {
  const image = participant.imageUrl
  if (typeof image === 'object' && image !== null && 'url' in image) {
    return (image as Media).url as string
  }
  return FALLBACK_AVATAR
}

function statusColor(status: Participant['status']): BadgeColor {
  switch (status) {
    case 'approved': return 'green'
    case 'need-info': return 'amber'
    case 'cancelled': return 'red'
    default: return 'zinc'
  }
}

function participantToQuickViewItem(participant: Participant, roleName: string): QuickViewItem {
  const fields: NonNullable<QuickViewItem['fields']> = []
  fields.push({ icon: <Mail className="size-4" />, text: participant.email })
  if (participant.phoneNumber) fields.push({ icon: <Phone className="size-4" />, text: participant.phoneNumber })
  if (participant.country) fields.push({ icon: <MapPin className="size-4" />, text: participant.country })
  if (participant.companyName) fields.push({ icon: <Building2 className="size-4" />, text: participant.companyName })
  if (participant.companyPosition) fields.push({ icon: <Briefcase className="size-4" />, text: participant.companyPosition })
  if (participant.companyWebsite) fields.push({ icon: <Globe className="size-4" />, text: participant.companyWebsite })
  if (participant.registrationDate) fields.push({ icon: <Calendar className="size-4" />, text: new Date(participant.registrationDate).toLocaleDateString() })

  const sections: NonNullable<QuickViewItem['sections']> = []
  if (participant.biography) sections.push({ title: 'Biography', content: participant.biography })
  if (participant.presentationTopic) sections.push({ title: 'Presentation', content: participant.presentationTopic })
  if (participant.presentationSummary) sections.push({ title: 'Presentation Summary', content: participant.presentationSummary })
  if (participant.technicalRequirements) sections.push({ title: 'Technical Requirements', content: participant.technicalRequirements })
  if (participant.internalNotes) sections.push({ title: 'Internal Notes', content: participant.internalNotes })

  const badges: NonNullable<QuickViewItem['badges']> = []
  if (participant.status) {
    badges.push({
      label: participant.status.replace('-', ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
      color: statusColor(participant.status),
    })
  }

  return {
    id: participant.id,
    title: participant.name,
    subtitle: roleName,
    imageUrl: getImageUrl(participant),
    badges,
    fields,
    sections,
    detailHref: `/dash/participants/${participant.id}`,
    editHref: `/dash/participants/${participant.id}/edit`,
  }
}

async function MemberCards({
  userId,
  organizationIds,
  eventId,
  roleId,
}: {
  userId: number
  organizationIds: number[]
  eventId?: string
  roleId?: string
}) {
  const participants = await getTwDashParticipants(userId, organizationIds, eventId)

  const filtered = roleId
    ? participants.filter((p) => String(getRoleId(p)) === roleId)
    : participants

  return (
    <>
      {filtered.map((participant) => {
        const role = participant.participantRole
        const roleName = typeof role === 'object' && role !== null
          ? (role as ParticipantRole).name
          : String(role)
        const detailItem = participantToQuickViewItem(participant, roleName)
        return (
          <MemberCard
            key={participant.id}
            name={participant.name}
            image={getImageUrl(participant)}
            role={roleName}
            detailHref={`/dash/participants/${participant.id}`}
            detailItem={detailItem}
          />
        )
      })}
    </>
  )
}


export default async function AllParticipantsPage({
  searchParams,
}: {
  searchParams: Promise<{ eventId?: string; roleId?: string }>
}) {
  const { eventId, roleId } = await searchParams

  const headers = await getHeaders()
  const payload = await getPayload({ config: await config })
  const { user } = await payload.auth({ headers })
  if (!user) redirect('/admin/login')

  const userId = typeof user.id === 'number' ? user.id : Number(user.id)
  const organizationIds = await getCachedUserOrgIds(userId)

  const [participantRoles, events] = await Promise.all([
    getCachedParticipantRoles(organizationIds),
    getTwDashEvents(userId, organizationIds),
  ])

  const roles = participantRoles.map((r) => ({ id: String(r.id), name: (r as ParticipantRole).name }))

  return (
    <>
      <PageHeader
        title="All Participants"
        description="Browse participants grouped by their role."
        tooltip="All participants across events"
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
          itemLabel="participant"
          hideCategories
          toolbar={
            roles.length > 0 ? (
              <RoleSelectClient roles={roles} selectedRoleId={roleId} />
            ) : undefined
          }
          cardSlot={
            <Suspense key={`${eventId}-${roleId}`} fallback={<ParticipantCardsSkeleton />}>
              <MemberCards
                userId={userId}
                organizationIds={organizationIds}
                eventId={eventId}
                roleId={roleId}
              />
            </Suspense>
          }
          renderCreateCategoryDrawer={(ctx) => (
            <CreateParticipantRoleDrawer
              eventId={ctx.eventId ? Number(ctx.eventId) : undefined}
              open={ctx.open}
              onOpenChange={ctx.onOpenChange}
              onCreated={ctx.onCreated}
            />
          )}
          renderCreateItemDrawer={(ctx) =>
            ctx.eventId && ctx.categoryId != null ? (
              <CreateParticipantDrawer
                open={ctx.open}
                onOpenChange={ctx.onOpenChange}
                eventId={Number(ctx.eventId)}
                participantRoleId={ctx.categoryId}
                participantRoleName={ctx.categoryName}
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
