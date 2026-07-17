import { getPayload } from 'payload'
import { redirect } from 'next/navigation'
import config from '@/payload.config'
import { headers } from 'next/headers'
import DesignToolClient from './DesignToolClient'

interface DesignToolPageProps {
  params: Promise<{ id: string }>
}

export default async function DesignToolPage({ params }: DesignToolPageProps) {
  const { id: eventId } = await params

  const payload = await getPayload({ config })
  const headersList = await headers()
  const { user } = await payload.auth({ headers: headersList })

  if (!user) {
    redirect('/admin/login')
  }

  return <DesignToolClient eventId={eventId} />
}
