'use client'

import { useState } from 'react'
import { MoreHorizontal } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { QuickViewDrawer } from '../../../components/QuickViewDrawer'
import type { QuickViewItem } from '../../../components/QuickViewDrawer'
import { PublicFormLinkActions } from '../../../components/PublicFormLinkActions'
import type { ParticipantRole } from '@/payload-types'

interface ParticipantRoleCardProps {
  role: ParticipantRole
  detailItem: QuickViewItem
}

export function ParticipantRoleCard({ role, detailItem }: ParticipantRoleCardProps) {
  const [open, setOpen] = useState(false)

  const subtitle = [
    role.isActive ? 'Active' : 'Inactive',
    role.requiredFields && role.requiredFields.length > 0
      ? `${role.requiredFields.length} required field${role.requiredFields.length !== 1 ? 's' : ''}`
      : 'No required fields',
  ].join(' · ')

  return (
    <>
      <div className="relative flex flex-col overflow-hidden rounded-2xl border border-border bg-background">
        <Button
          variant="ghost"
          size="icon"
          className="absolute top-3 right-3 z-10 size-8 bg-background/80 text-muted-foreground backdrop-blur-sm hover:bg-background"
          aria-label="View details"
          onClick={() => setOpen(true)}
        >
          <MoreHorizontal className="size-4" />
        </Button>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex aspect-video w-full items-center justify-center bg-muted text-3xl font-medium text-muted-foreground cursor-pointer"
        >
          {role.name.charAt(0).toUpperCase()}
        </button>
        <div className="flex flex-col gap-3 p-6 text-center">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="text-xl font-medium text-primary hover:underline"
          >
            {role.name}
          </button>
          <p className="text-sm text-muted-foreground">{subtitle}</p>
          <PublicFormLinkActions url={role.publicFormLink} />
        </div>
      </div>
      <QuickViewDrawer
        item={open ? detailItem : null}
        onClose={() => setOpen(false)}
        actions={<PublicFormLinkActions url={role.publicFormLink} />}
      />
    </>
  )
}
