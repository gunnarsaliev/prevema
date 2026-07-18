'use server'

import configPromise from '@payload-config'
import { getPayload } from 'payload'
import { headers as getHeaders } from 'next/headers'
import { revalidatePath, revalidateTag } from 'next/cache'
import { orgEventsTag, orgLayoutTag, orgCountsTag } from '@/lib/cached-queries'

export type QuickCreateEventResult =
  | { success: true; event: { id: number; name: string } }
  | { success: false; message: string }

export async function quickCreateEvent(data: {
  name: string
  startDate: string
  organizationId: number | null
}): Promise<QuickCreateEventResult> {
  try {
    const headers = await getHeaders()
    const payload = await getPayload({ config: configPromise })
    const { user } = await payload.auth({ headers })

    if (!user) return { success: false, message: 'Unauthorized. Please log in.' }

    const eventData: Record<string, unknown> = {
      name: data.name,
      startDate: data.startDate,
      status: 'open',
      eventType: 'physical',
    }
    if (data.organizationId != null) eventData.organization = data.organizationId

    const created = await payload.create({
      collection: 'events',
      data: eventData as any,
      user,
      overrideAccess: false,
    })

    revalidatePath('/dash/events')
    revalidatePath('/dash/participants')

    if (data.organizationId) {
      revalidateTag(orgEventsTag(data.organizationId))
      revalidateTag(orgLayoutTag(data.organizationId))
      revalidateTag(orgCountsTag(data.organizationId))
    }

    return {
      success: true,
      event: { id: typeof created.id === 'number' ? created.id : Number(created.id), name: created.name },
    }
  } catch (err) {
    return { success: false, message: err instanceof Error ? err.message : 'Failed to create event.' }
  }
}
