'use client'

import { Team9 } from '@/components/team9'
import { CreateParticipantRoleDrawer } from './create/CreateParticipantRoleDrawer'
import { CreateParticipantDrawer } from './create/CreateParticipantDrawer'

interface ParticipantsTeam9ClientProps {
  eventId?: string
  toolbar?: React.ReactNode
  cardSlot?: React.ReactNode
}

/**
 * Client-boundary wrapper around Team9 for the participants page.
 * Team9's create-drawer render props are functions, which cannot cross the
 * server→client boundary — this component must own their construction.
 */
export function ParticipantsTeam9Client({ eventId, toolbar, cardSlot }: ParticipantsTeam9ClientProps) {
  return (
    <Team9
      categories={[]}
      members={[]}
      eventId={eventId}
      itemLabel="participant"
      hideCategories
      toolbar={toolbar}
      cardSlot={cardSlot}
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
