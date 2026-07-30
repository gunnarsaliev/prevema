'use client'

import { Team9 } from '@/components/team9'
import { CreatePartnerTypeDrawer } from './create/CreatePartnerTypeDrawer'
import { CreatePartnerDrawer } from './create/CreatePartnerDrawer'

interface PartnersTeam9ClientProps {
  eventId?: string
  toolbar?: React.ReactNode
  cardSlot?: React.ReactNode
  manageLink?: { href: string; label: string }
}

/**
 * Client-boundary wrapper around Team9 for the partners page.
 * Team9's create-drawer render props are functions, which cannot cross the
 * server→client boundary — this component must own their construction.
 */
export function PartnersTeam9Client({
  eventId,
  toolbar,
  cardSlot,
  manageLink,
}: PartnersTeam9ClientProps) {
  return (
    <Team9
      categories={[]}
      members={[]}
      eventId={eventId}
      itemLabel="partner"
      hideCategories
      toolbar={toolbar}
      cardSlot={cardSlot}
      manageLink={manageLink}
      renderCreateCategoryDrawer={(ctx) => (
        <CreatePartnerTypeDrawer
          eventId={ctx.eventId ? Number(ctx.eventId) : undefined}
          open={ctx.open}
          onOpenChange={ctx.onOpenChange}
          onCreated={ctx.onCreated}
        />
      )}
      renderCreateItemDrawer={(ctx) =>
        ctx.eventId && ctx.categoryId != null ? (
          <CreatePartnerDrawer
            open={ctx.open}
            onOpenChange={ctx.onOpenChange}
            eventId={Number(ctx.eventId)}
            partnerTypeId={ctx.categoryId}
            partnerTypeName={ctx.categoryName}
            onSubmitting={ctx.onSubmitting}
            onCreated={ctx.onCreated}
          />
        ) : null
      }
    />
  )
}
