import Link from 'next/link'
import { headers as getHeaders } from 'next/headers'
import { notFound, redirect } from 'next/navigation'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { getCachedUserOrgIds, getCachedPartnerTypes } from '@/lib/cached-queries'
import { getTwDashPartners } from '../../../partners/data'
import { getTwDashEvent } from '../../data'
import type { Metadata } from 'next'
import { Partners9 } from '@/components/partners9'
import type { Partner, PartnerType, Media, PartnerTier } from '@/payload-types'
import type { QuickViewItem, BadgeColor } from '@/app/(frontend)/dash/components/QuickViewDrawer'
import { Mail, User, Briefcase, Globe, Calendar } from 'lucide-react'
import { PageHeader } from '@/components/layout/page-header'
import { Button } from '@/components/ui/button'

export const metadata: Metadata = {
  title: 'Partners',
}

function getPartnerTypeId(partner: Partner): number | null {
  const type = partner.partnerType
  return typeof type === 'object' && type !== null ? (type as PartnerType).id : Number(type)
}

function getPartnerTypeName(partner: Partner): string {
  const type = partner.partnerType
  return typeof type === 'object' && type !== null ? (type as PartnerType).name : String(type)
}

function getTierName(partner: Partner): string | null {
  const tier = partner.tier
  if (typeof tier === 'object' && tier !== null) return (tier as PartnerTier).name
  return null
}

function getLogoUrl(partner: Partner): string {
  const logo = partner.companyLogo
  if (typeof logo === 'object' && logo !== null && 'url' in logo) {
    return (logo as Media).url as string
  }
  if (partner.companyLogoUrl) return partner.companyLogoUrl
  return 'https://deifkwefumgah.cloudfront.net/shadcnblocks/block/avatar-1.webp'
}

function statusColor(status: Partner['status']): BadgeColor {
  switch (status) {
    case 'confirmed':
      return 'green'
    case 'contacted':
      return 'blue'
    case 'declined':
      return 'red'
    default:
      return 'zinc'
  }
}

function partnerToQuickViewItem(
  partner: Partner,
  typeName: string,
  eventId: string,
): QuickViewItem {
  const fields: NonNullable<QuickViewItem['fields']> = []

  fields.push({ icon: <User className="size-4" />, text: partner.contactPerson })
  fields.push({ icon: <Mail className="size-4" />, text: partner.contactEmail })

  if (partner.fieldOfExpertise) {
    fields.push({ icon: <Briefcase className="size-4" />, text: partner.fieldOfExpertise })
  }

  if (partner.companyWebsiteUrl) {
    fields.push({ icon: <Globe className="size-4" />, text: partner.companyWebsiteUrl })
  }

  if (partner.registrationDate) {
    fields.push({
      icon: <Calendar className="size-4" />,
      text: new Date(partner.registrationDate).toLocaleDateString(),
    })
  }

  const sections: NonNullable<QuickViewItem['sections']> = []

  if (partner.companyDescription) {
    sections.push({ title: 'About', content: partner.companyDescription })
  }

  if (partner.additionalNotes) {
    sections.push({ title: 'Internal Notes', content: partner.additionalNotes })
  }

  const badges: NonNullable<QuickViewItem['badges']> = []
  if (partner.status) {
    badges.push({
      label: partner.status.replace(/\b\w/g, (c) => c.toUpperCase()),
      color: statusColor(partner.status),
    })
  }

  return {
    id: partner.id,
    title: partner.companyName,
    subtitle: typeName,
    imageUrl: getLogoUrl(partner),
    badges,
    fields,
    sections,
    detailHref: `/dash/events/${eventId}/partners/${partner.id}`,
    editHref: `/dash/partners/${partner.id}/edit`,
  }
}

export default async function EventPartnersPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: eventId } = await params

  const headers = await getHeaders()
  const payload = await getPayload({ config: await config })
  const { user } = await payload.auth({ headers })

  if (!user) redirect('/admin/login')

  const userId = typeof user.id === 'number' ? user.id : Number(user.id)
  const organizationIds = await getCachedUserOrgIds(userId)
  if (organizationIds.length === 0) notFound()

  const event = await getTwDashEvent(eventId, userId)
  if (!event) notFound()

  const [partners, partnerTypes] = await Promise.all([
    getTwDashPartners(userId, organizationIds, eventId),
    getCachedPartnerTypes(organizationIds, eventId),
  ])

  const typeById = new Map(partnerTypes.map((type) => [type.id, type as PartnerType]))

  function resolveTypeName(partner: Partner): string {
    const id = getPartnerTypeId(partner)
    return id
      ? (typeById.get(id)?.name ?? getPartnerTypeName(partner))
      : getPartnerTypeName(partner)
  }

  const categories = Array.from(new Set(partners.map(resolveTypeName))).sort()

  const members = partners.map((partner) => {
    const typeName = resolveTypeName(partner)
    return {
      name: partner.companyName,
      image: getLogoUrl(partner),
      role: partner.contactPerson,
      detailHref: `/dash/events/${eventId}/partners/${partner.id}`,
      detailItem: partnerToQuickViewItem(partner, typeName, eventId),
      categories: typeName,
      partnerTypeId: getPartnerTypeId(partner),
      tierName: getTierName(partner),
    }
  })

  return (
    <>
      <PageHeader
        title="Partners"
        description="Manage partners registered for this event."
        tooltip="Partners registered for this event"
        button={
          <Button variant="outline" asChild>
            <Link href={`/dash/events/${eventId}/partner-types`}>Partner types</Link>
          </Button>
        }
      />
      <Partners9
        categories={categories}
        members={members}
        organizationId={organizationIds[0] != null ? String(organizationIds[0]) : null}
        eventId={eventId}
      />
    </>
  )
}
