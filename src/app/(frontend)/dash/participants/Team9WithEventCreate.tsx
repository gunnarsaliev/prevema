'use client'

import { useCallback, useState } from 'react'
import { Team9 } from '@/components/team9'
import { CreateEventDrawer } from './CreateEventDrawer'
import type { QuickViewItem } from '@/app/(frontend)/dash/components/QuickViewDrawer'

interface Member {
  name: string
  image: string
  role: string
  detailHref?: string
  detailItem?: QuickViewItem
  categories: string
  roleId?: number | null
}

interface Team9WithEventCreateProps {
  categories: string[]
  members: Member[]
  title?: string
  description?: string
  headerAction?: React.ReactNode
  organizationId?: string | null
  organizationNumericId?: number | null
  eventId?: string
}

export function Team9WithEventCreate({
  organizationNumericId,
  ...props
}: Team9WithEventCreateProps) {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [pendingOnCreated, setPendingOnCreated] = useState<
    ((item: { name: string; id: number }) => void) | null
  >(null)

  const handleCreateTab = useCallback(
    (onCreated: (item: { name: string; id: number }) => void) => {
      setPendingOnCreated(() => onCreated)
      setDrawerOpen(true)
    },
    [],
  )

  return (
    <>
      <Team9 {...props} onCreateTab={handleCreateTab} />
      <CreateEventDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        organizationId={organizationNumericId ?? null}
        onCreated={(event) => {
          pendingOnCreated?.(event)
          setPendingOnCreated(null)
          setDrawerOpen(false)
        }}
      />
    </>
  )
}
