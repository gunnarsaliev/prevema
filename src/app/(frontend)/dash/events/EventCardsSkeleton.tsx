import { Skeleton } from '@/components/ui/skeleton'

export function EventCardsSkeleton({ cards = 8 }: { cards?: number }) {
  return (
    <div className="mt-9 grid gap-8 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {Array.from({ length: cards }).map((_, i) => (
        <div key={i} className="overflow-hidden rounded-2xl border border-border bg-background">
          <Skeleton className="aspect-video w-full rounded-none" />
          <div className="flex flex-col items-center gap-2 p-6">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-5 w-16 rounded-full" />
          </div>
        </div>
      ))}
    </div>
  )
}
