import { PageHeader } from '@/components/layout/page-header'
import { PartnersTableSkeleton } from './PartnersTable'

export default function Loading() {
  return (
    <>
      <PageHeader
        title="All Partners"
        description="Manage partners across all events."
        tooltip="All partners across events"
      />
      <PartnersTableSkeleton />
    </>
  )
}
