'use client'

import { useState } from 'react'
import { MoreHorizontal } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { QuickViewDrawer } from '@/app/(frontend)/dash/components/QuickViewDrawer'
import type { QuickViewItem } from '@/app/(frontend)/dash/components/QuickViewDrawer'

const FALLBACK_LOGO = 'https://deifkwefumgah.cloudfront.net/shadcnblocks/block/avatar-1.webp'

interface PartnerCardProps {
  name: string
  image: string | null
  typeName: string
  detailHref: string
  detailItem: QuickViewItem
}

export function PartnerCard({ name, image, typeName, detailHref, detailItem }: PartnerCardProps) {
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
        <img
          src={image ?? FALLBACK_LOGO}
          alt={name}
          className="mx-auto aspect-square size-28 rounded-full border border-border object-cover"
        />
        <div className="mt-6 flex flex-col justify-center">
          <a href={detailHref} className="text-xl font-medium text-primary hover:underline">
            {name}
          </a>
          <p className="text-sm text-muted-foreground">{typeName}</p>
        </div>
      </div>
      <QuickViewDrawer item={open ? detailItem : null} onClose={() => setOpen(false)} />
    </>
  )
}
