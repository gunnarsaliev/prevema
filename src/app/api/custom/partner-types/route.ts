import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@/payload.config'

export async function GET(req: NextRequest) {
  try {
    const payload = await getPayload({ config })
    const { user } = await payload.auth({ headers: req.headers })

    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    const eventId = searchParams.get('event')

    const where: any = { isActive: { not_equals: false } }
    if (eventId) {
      where.event = { equals: eventId }
    }

    const result = await payload.find({
      collection: 'partner-types',
      where,
      limit: 100,
      depth: 0,
    })

    const partnerTypes = result.docs.map((pt) => ({
      id: pt.id,
      name: pt.name,
    }))

    return NextResponse.json({ success: true, partnerTypes })
  } catch (error) {
    return NextResponse.json(
      {
        error: 'Failed to load partner types',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 },
    )
  }
}
