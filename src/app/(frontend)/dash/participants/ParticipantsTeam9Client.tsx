'use client'

import { Team9 } from '@/components/team9'
import { CreateParticipantRoleDrawer } from './create/CreateParticipantRoleDrawer'
import { CreateParticipantDrawer } from './create/CreateParticipantDrawer'
import { CreateParticipantFormDrawer } from './CreateParticipantFormDrawer'

interface EventOption {
  id: number
  name: string
}

interface RoleOption {
  id: number
  name: string
}

interface ParticipantMember {
  name: string
  image: string
  role: string
  detailHref?: string
  detailItem?: import('@/app/(frontend)/dash/components/QuickViewDrawer').QuickViewItem
  categories: string
  roleId?: number | null
}

interface ParticipantsTeam9ClientProps {
  eventId?: string
  toolbar?: React.ReactNode
  cardSlot?: React.ReactNode
  events?: EventOption[]
  participantRoles?: RoleOption[]
  categories?: string[]
  members?: ParticipantMember[]
  publicFormUrlBase?: string
  hideCategories?: boolean
  manageLink?: { href: string; label: string }
}

/**
 * Client-boundary wrapper around Team9 for the participants page.
 * Team9's create-drawer render props are functions, which cannot cross the
 * server→client boundary — this component must own their construction.
 */
export function ParticipantsTeam9Client({
  eventId,
  toolbar,
  cardSlot,
  events = [],
  participantRoles = [],
  categories,
  members,
  publicFormUrlBase,
  hideCategories,
  manageLink,
}: ParticipantsTeam9ClientProps) {
  return (
    <Team9
      categories={categories ?? []}
      members={members ?? []}
      eventId={eventId}
      itemLabel="participant"
      hideCategories={hideCategories}
      toolbar={toolbar}
      publicFormUrlBase={publicFormUrlBase}
      cardSlot={cardSlot}
      manageLink={manageLink}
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
      renderCreateItemFallbackDrawer={(ctx) => (
        <CreateParticipantFormDrawer
          open={ctx.open}
          onOpenChange={ctx.onOpenChange}
          eventId={eventId ? Number(eventId) : undefined}
          events={eventId ? undefined : events}
          participantRoles={participantRoles}
          onCreated={ctx.onCreated}
        />
      )}
    />
  )
}
