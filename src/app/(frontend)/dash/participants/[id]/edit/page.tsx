import { headers as getHeaders } from 'next/headers'
import { notFound, redirect } from 'next/navigation'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { getCachedUserOrgIds, getCachedParticipantRoles } from '@/lib/cached-queries'
import { getTwDashParticipant } from '../../data'
import { ParticipantForm } from '../../create/ParticipantForm'
import { DashBreadcrumb } from '@/components/dash-breadcrumb'
import type { Metadata } from 'next'
import type { Participant, Media } from '@/payload-types'
import type { ParticipantFormValues } from '@/lib/schemas/participant'

function getMediaUrl(value: number | Media | null | undefined): string | null {
  if (!value) return null
  if (typeof value === 'object' && 'url' in value) {
    const url = value.url
    if (!url) return null
    return url.startsWith('/') ? `${process.env.NEXT_PUBLIC_SERVER_URL || ''}${url}` : url
  }
  return null
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id } = await params
  const headers = await getHeaders()
  const payload = await getPayload({ config: await config })
  const { user } = await payload.auth({ headers })
  if (!user) return {}
  const userId = typeof user.id === 'number' ? user.id : Number(user.id)
  const participant = await getTwDashParticipant(id, userId)
  return { title: participant?.name ? `Edit ${participant.name}` : 'Edit Participant' }
}

function relationId(value: unknown): number | null {
  if (!value) return null
  if (typeof value === 'number') return value
  if (typeof value === 'object' && value !== null && 'id' in value) {
    return (value as { id: number }).id
  }
  return null
}

function buildDefaultValues(participant: Participant): ParticipantFormValues {
  const eventId = relationId(participant.event)
  const participantRoleId = relationId(participant.participantRole)
  const imageUrlId = relationId(participant.imageUrl)
  const companyLogoUrlId = relationId(participant.companyLogoUrl)

  return {
    name: participant.name,
    email: participant.email,
    event: eventId ?? 0,
    participantRole: participantRoleId ?? 0,
    status: participant.status ?? 'not-approved',
    imageUrl: imageUrlId,
    biography: participant.biography ?? null,
    country: participant.country ?? null,
    phoneNumber: participant.phoneNumber ?? null,
    companyLogoUrl: companyLogoUrlId,
    companyName: participant.companyName ?? null,
    companyPosition: participant.companyPosition ?? null,
    companyWebsite: participant.companyWebsite ?? null,
    internalNotes: participant.internalNotes ?? null,
    presentationTopic: participant.presentationTopic ?? null,
    presentationSummary: participant.presentationSummary ?? null,
    technicalRequirements: participant.technicalRequirements ?? null,
  }
}

export default async function EditParticipantPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params

  const headers = await getHeaders()
  const payload = await getPayload({ config: await config })
  const { user } = await payload.auth({ headers })

  if (!user) redirect('/admin/login')

  const userId = typeof user.id === 'number' ? user.id : Number(user.id)
  const organizationIds = await getCachedUserOrgIds(userId)
  if (organizationIds.length === 0) notFound()

  const [participant, participantRoles] = await Promise.all([
    getTwDashParticipant(id, userId),
    getCachedParticipantRoles(organizationIds),
  ])

  if (!participant) notFound()

  const eventId = relationId(participant.event)
  const eventName =
    typeof participant.event === 'object' && participant.event !== null
      ? ((participant.event as { name?: string }).name ?? null)
      : null

  if (!eventId || !eventName) notFound()

  return (
    <>
      <DashBreadcrumb
        items={[
          { label: 'Participants', href: '/dash/participants' },
          { label: participant.name, href: `/dash/participants/${id}` },
          { label: 'Edit' },
        ]}
      />
      <div className="px-8 py-8">
        <ParticipantForm
          mode="edit"
          participantId={id}
          eventId={eventId}
          eventName={eventName}
          participantRoles={participantRoles.map((r) => ({ id: r.id, name: r.name }))}
          defaultValues={buildDefaultValues(participant)}
          imageUrlPreview={getMediaUrl(participant.imageUrl)}
        />
      </div>
    </>
  )
}
