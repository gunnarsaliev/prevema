'use client'

import { Team9 } from '@/components/team9'
import type { QuickViewItem } from '@/app/(frontend)/dash/components/QuickViewDrawer'
import { CreateParticipantRoleDrawer } from '../../../participants/create/CreateParticipantRoleDrawer'
import { CreateParticipantDrawer } from '../../../participants/create/CreateParticipantDrawer'

interface Member {
  name: string
  image: string
  role: string
  detailHref?: string
  detailItem?: QuickViewItem
  categories: string
  roleId?: number | null
}

interface EventParticipantsTeam9ClientProps {
  title: string
  description: string
  categories: string[]
  members: Member[]
  eventId: string
}

/**
 * Client-boundary wrapper around Team9 for the per-event participants page.
 * Team9's create-drawer render props are functions, which cannot cross the
 * server→client boundary — this component must own their construction.
 */
export function EventParticipantsTeam9Client({
  title,
  description,
  categories,
  members,
  eventId,
}: EventParticipantsTeam9ClientProps) {
  return (
    <Team9
      title={title}
      description={description}
      categories={categories}
      members={members}
      eventId={eventId}
      itemLabel="participant"
      renderCreateCategoryDrawer={(ctx) => (
        <CreateParticipantRoleDrawer
          eventId={ctx.eventId ? Number(ctx.eventId) : undefined}
          open={ctx.open}
          onOpenChange={ctx.onOpenChange}
          onCreated={ctx.onCreated}
        />
      )}
      renderCreateItemDrawer={(ctx) =>
        ctx.eventId && ctx.categoryId != null ? (
          <CreateParticipantDrawer
            open={ctx.open}
            onOpenChange={ctx.onOpenChange}
            eventId={Number(ctx.eventId)}
            participantRoleId={ctx.categoryId}
            participantRoleName={ctx.categoryName}
            onSubmitting={ctx.onSubmitting}
            onCreated={ctx.onCreated}
          />
        ) : null
      }
    />
  )
}
