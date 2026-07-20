import { Skeleton } from '@/components/ui/skeleton'

/** Individual skeleton cards to slot into the Team9 grid alongside the "Add new" card. */
export function ParticipantCardsSkeleton({ cards = 7 }: { cards?: number }) {
  return (
    <>
      {Array.from({ length: cards }).map((_, i) => (
        <div key={i} className="rounded-2xl border border-border bg-background p-7 text-center">
          <Skeleton className="mx-auto size-28 rounded-full" />
          <div className="mt-6 flex flex-col items-center gap-2">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-4 w-24" />
          </div>
        </div>
      ))}
    </>
  )
}

export function ParticipantsGridSkeleton({ cards = 8 }: { cards?: number }) {
  return (
    <div className="pt-4 pb-32">
      <div className="container">
        <div className="mt-4">
          {/* toolbar row */}
          <div className="flex items-center justify-between">
            <Skeleton className="h-4 w-28" />
            <div className="flex items-center gap-2">
              <Skeleton className="h-9 w-44 rounded-md" />
              <Skeleton className="size-9 rounded-md" />
            </div>
          </div>
          {/* card grid */}
          <div className="mt-9 grid gap-8 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: cards }).map((_, i) => (
              <div key={i} className="rounded-2xl border border-border bg-background p-7 text-center">
                <Skeleton className="mx-auto size-28 rounded-full" />
                <div className="mt-6 flex flex-col items-center gap-2">
                  <Skeleton className="h-5 w-32" />
                  <Skeleton className="h-4 w-24" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
