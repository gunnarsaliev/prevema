import { PageHeader } from '@/components/layout/page-header'
import { Skeleton } from '@/components/ui/skeleton'
import { PartnersGridSkeleton } from './PartnerCardsSkeleton'

export default function PartnersLoading() {
  return (
    <>
      <PageHeader
        title="All Partners"
        description="Browse partners grouped by their type."
        tooltip="All partners across events"
      />
      <div className="container -mx-0 mb-2 border-b py-3">
        <div className="flex gap-6 px-8">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-16" />
        </div>
      </div>
      <PartnersGridSkeleton />
    </>
  )
}
