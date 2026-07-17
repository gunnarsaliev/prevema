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

    const orgs = (user as any).organizations
    const orgIds: number[] = Array.isArray(orgs)
      ? orgs.map((o: any) => (typeof o === 'object' ? o.id : Number(o))).filter(Boolean)
      : []

    const result = await payload.find({
      collection: 'partner-tiers',
      where: orgIds.length > 0 ? { organization: { in: orgIds } } : {},
      limit: 200,
      depth: 0,
      overrideAccess: true,
    })

    return NextResponse.json({
      success: true,
      tiers: result.docs.map((t) => ({ id: t.id, name: t.name })),
    })
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to load partner tiers', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 },
    )
  }
}
