import { headers as getHeaders } from 'next/headers'
import { redirect } from 'next/navigation'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { getCachedUserOrgIds, getCachedParticipantRoles } from '@/lib/cached-queries'
import { getTwDashParticipants } from './data'
import { getTwDashEvents } from '../events/data'
import type { Metadata } from 'next'
import { Team9WithEventCreate } from './Team9WithEventCreate'
import type { Participant, ParticipantRole, Media } from '@/payload-types'
import type { QuickViewItem, BadgeColor } from '@/app/(frontend)/dash/components/QuickViewDrawer'
import { Mail, Phone, MapPin, Building2, Briefcase, Globe, Calendar } from 'lucide-react'
import { ParticipantsPageActions } from './ParticipantsPageActions'
import { PageHeader } from '@/components/layout/page-header'

export const metadata: Metadata = {
  title: 'All Participants',
}

const FALLBACK_AVATAR = 'https://deifkwefumgah.cloudfront.net/shadcnblocks/block/avatar-1.webp'

function getRoleId(participant: Participant): number | null {
  const role = participant.participantRole
  return typeof role === 'object' && role !== null ? (role as ParticipantRole).id : Number(role)
}

function getRoleName(participant: Participant): string {
  const role = participant.participantRole
  return typeof role === 'object' && role !== null ? (role as ParticipantRole).name : String(role)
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

export default async function AllParticipantsPage({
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

  const [participants, participantRoles, events] = await Promise.all([
    getTwDashParticipants(userId, organizationIds, eventId),
    getCachedParticipantRoles(organizationIds),
    getTwDashEvents(userId, organizationIds),
  ])

  const roleById = new Map(participantRoles.map((role) => [role.id, role as ParticipantRole]))

  function resolveRoleName(participant: Participant): string {
    const id = getRoleId(participant)
    return id ? (roleById.get(id)?.name ?? getRoleName(participant)) : getRoleName(participant)
  }

  const categories = Array.from(new Set(participants.map(resolveRoleName))).sort()

  const members = participants.map((participant) => {
    const roleName = resolveRoleName(participant)
    return {
      name: participant.name,
      image: getImageUrl(participant),
      role: roleName,
      detailHref: `/dash/participants/${participant.id}`,
      detailItem: participantToQuickViewItem(participant, roleName),
      categories: roleName,
      roleId: getRoleId(participant),
    }
  })

  const organizationId = organizationIds[0] != null ? String(organizationIds[0]) : null

  return (
    <>
      <PageHeader
        title="All Participants"
        description="Browse participants grouped by their role."
        tooltip="All participants across events"
      />
      <Team9WithEventCreate
        title="All Participants"
        description="Browse participants grouped by their role."
        categories={categories}
        members={members}
        organizationId={organizationId}
        eventId={eventId}
        events={events.map((e) => ({ id: String(e.id), name: e.name }))}
        headerAction={<ParticipantsPageActions />}
        organizationNumericId={organizationIds[0] ?? null}
      />
    </>
  )
}
