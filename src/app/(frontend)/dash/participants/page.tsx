import { headers as getHeaders } from 'next/headers'
import { redirect } from 'next/navigation'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { getCachedUserOrgIds } from '@/lib/cached-queries'
import { getTwDashParticipants } from './data'
import { getTwDashPartners } from '../partners/data'
import type { Metadata } from 'next'
import { Team9 } from '@/components/team9'
import type { Participant, Partner, Media, Event } from '@/payload-types'
import type { QuickViewItem, BadgeColor } from '@/app/(frontend)/dash/components/QuickViewDrawer'
import { Mail, Phone, MapPin, Building2, Briefcase, Globe, Calendar, User } from 'lucide-react'
import { ParticipantsPageActions } from './ParticipantsPageActions'

export const metadata: Metadata = {
  title: 'All Participants',
}

const FALLBACK_AVATAR = 'https://deifkwefumgah.cloudfront.net/shadcnblocks/block/avatar-1.webp'

function getEventName(event: unknown): string {
  if (typeof event === 'object' && event !== null && 'name' in event) {
    return (event as Event).name ?? 'Unknown event'
  }
  return 'Unknown event'
}

function statusColor(status: Participant['status']): BadgeColor {
  switch (status) {
    case 'approved': return 'green'
    case 'need-info': return 'amber'
    case 'cancelled': return 'red'
    default: return 'zinc'
  }
}

function partnerStatusColor(status: Partner['status']): BadgeColor {
  switch (status) {
    case 'confirmed': return 'green'
    case 'contacted': return 'blue'
    case 'declined': return 'red'
    default: return 'zinc'
  }
}

function participantToQuickViewItem(participant: Participant, eventName: string): QuickViewItem {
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

  const image = participant.imageUrl
  const imageUrl =
    typeof image === 'object' && image !== null && 'url' in image
      ? ((image as Media).url ?? FALLBACK_AVATAR)
      : FALLBACK_AVATAR

  return {
    id: participant.id,
    title: participant.name,
    subtitle: eventName,
    imageUrl,
    badges,
    fields,
    sections,
    detailHref: `/dash/participants/${participant.id}`,
    editHref: `/dash/participants/${participant.id}/edit`,
  }
}

function partnerToQuickViewItem(partner: Partner, eventName: string): QuickViewItem {
  const fields: NonNullable<QuickViewItem['fields']> = []
  fields.push({ icon: <User className="size-4" />, text: partner.contactPerson })
  fields.push({ icon: <Mail className="size-4" />, text: partner.contactEmail })
  if (partner.fieldOfExpertise) fields.push({ icon: <Briefcase className="size-4" />, text: partner.fieldOfExpertise })
  if (partner.companyWebsiteUrl) fields.push({ icon: <Globe className="size-4" />, text: partner.companyWebsiteUrl })
  if (partner.registrationDate) fields.push({ icon: <Calendar className="size-4" />, text: new Date(partner.registrationDate).toLocaleDateString() })

  const sections: NonNullable<QuickViewItem['sections']> = []
  if (partner.companyDescription) sections.push({ title: 'About', content: partner.companyDescription })
  if (partner.additionalNotes) sections.push({ title: 'Internal Notes', content: partner.additionalNotes })

  const badges: NonNullable<QuickViewItem['badges']> = []
  if (partner.status) {
    badges.push({
      label: partner.status.replace(/\b\w/g, (c) => c.toUpperCase()),
      color: partnerStatusColor(partner.status),
    })
  }

  const logo = partner.companyLogo
  const imageUrl =
    typeof logo === 'object' && logo !== null && 'url' in logo
      ? ((logo as Media).url ?? partner.companyLogoUrl ?? FALLBACK_AVATAR)
      : partner.companyLogoUrl ?? FALLBACK_AVATAR

  return {
    id: partner.id,
    title: partner.companyName,
    subtitle: eventName,
    imageUrl,
    badges,
    fields,
    sections,
    detailHref: `/dash/partners/${partner.id}`,
    editHref: `/dash/partners/${partner.id}/edit`,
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

  const [participants, partners] = await Promise.all([
    getTwDashParticipants(userId, organizationIds, eventId),
    getTwDashPartners(userId, organizationIds, eventId),
  ])

  const participantMembers = participants.map((participant) => {
    const eventName = getEventName(participant.event)
    return {
      name: participant.name,
      image:
        typeof participant.imageUrl === 'object' &&
        participant.imageUrl !== null &&
        'url' in participant.imageUrl
          ? ((participant.imageUrl as Media).url ?? FALLBACK_AVATAR)
          : FALLBACK_AVATAR,
      role: eventName,
      detailHref: `/dash/participants/${participant.id}`,
      detailItem: participantToQuickViewItem(participant, eventName),
      categories: eventName,
      roleId: null,
    }
  })

  const partnerMembers = partners.map((partner) => {
    const eventName = getEventName(partner.event)
    const logo = partner.companyLogo
    const image =
      typeof logo === 'object' && logo !== null && 'url' in logo
        ? ((logo as Media).url ?? partner.companyLogoUrl ?? FALLBACK_AVATAR)
        : partner.companyLogoUrl ?? FALLBACK_AVATAR
    return {
      name: partner.companyName,
      image,
      role: eventName,
      detailHref: `/dash/partners/${partner.id}`,
      detailItem: partnerToQuickViewItem(partner, eventName),
      categories: eventName,
      roleId: null,
    }
  })

  const members = [...participantMembers, ...partnerMembers]
  const categories = Array.from(new Set(members.map((m) => m.categories))).sort()

  return (
    <Team9
      title="All Participants & Partners"
      description="Browse all participants and partners grouped by event."
      categories={categories}
      members={members}
      organizationId={organizationIds[0] != null ? String(organizationIds[0]) : null}
      eventId={eventId}
      headerAction={<ParticipantsPageActions />}
    />
  )
}
