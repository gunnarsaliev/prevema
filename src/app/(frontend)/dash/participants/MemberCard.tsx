'use client'

import { useState } from 'react'
import { MoreHorizontal } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { QuickViewDrawer } from '@/app/(frontend)/dash/components/QuickViewDrawer'
import type { QuickViewItem } from '@/app/(frontend)/dash/components/QuickViewDrawer'

interface MemberCardProps {
  name: string
  image: string
  role: string
  detailHref: string
  detailItem: QuickViewItem
}

export function MemberCard({ name, image, role, detailHref, detailItem }: MemberCardProps) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <div className="relative rounded-2xl border border-border bg-background p-7 text-center">
        <Button
          variant="ghost"
          size="icon"
          className="absolute top-3 right-3 size-8 text-muted-foreground"
          aria-label="View details"
          onClick={() => setOpen(true)}
        >
          <MoreHorizontal className="size-4" />
        </Button>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="mx-auto block cursor-pointer rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          aria-label={`View details for ${name}`}
        >
          <img
            src={image}
            alt={name}
            className="aspect-square size-28 rounded-full border border-border object-cover transition-opacity hover:opacity-80"
          />
        </button>
        <div className="mt-6 flex flex-col justify-center">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="text-xl font-medium text-primary hover:underline focus:outline-none"
          >
            {name}
          </button>
          <p className="text-sm text-muted-foreground">{role}</p>
        </div>
      </div>
      <QuickViewDrawer item={open ? detailItem : null} onClose={() => setOpen(false)} />
    </>
  )
}
