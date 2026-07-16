import { headers as getHeaders } from 'next/headers'
import { notFound, redirect } from 'next/navigation'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { getCachedUserOrgIds, getCachedPartnerTypes } from '@/lib/cached-queries'
import { getTwDashEvent } from '../../data'
import { PartnerTypesTable } from './PartnerTypesTable'
import type { Metadata } from 'next'
import type { PartnerType } from '@/payload-types'

export const metadata: Metadata = {
  title: 'Partner Types',
}

export default async function PartnerTypesPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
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

  const partnerTypes = await getCachedPartnerTypes(organizationIds, eventId)

  return (
    <PartnerTypesTable
      partnerTypes={partnerTypes as PartnerType[]}
      eventId={eventId}
      eventName={event.name}
    />
  )
}
