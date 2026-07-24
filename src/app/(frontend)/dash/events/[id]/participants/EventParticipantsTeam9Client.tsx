'use client'

import { useMemo, useState } from 'react'
import { Team9 } from '@/components/team9'
import type { QuickViewItem } from '@/app/(frontend)/dash/components/QuickViewDrawer'
import { CreateParticipantRoleDrawer } from '../../../participants/create/CreateParticipantRoleDrawer'
import { CreateParticipantDrawer } from '../../../participants/create/CreateParticipantDrawer'
import { GenerateWithPrevemaDrawer } from '../../../participants/GenerateWithPrevemaDrawer'
import type { AvailableParticipant } from '../../../participants/GenerateWithPrevemaDrawer'
import { BulkEmailDrawer } from '@/components/BulkEmailDrawer'
import { Button } from '@/components/ui/button'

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
  organizationId: string | null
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
  organizationId,
}: EventParticipantsTeam9ClientProps) {
  const [generateDesignOpen, setGenerateDesignOpen] = useState(false)
  const [sendEmailOpen, setSendEmailOpen] = useState(false)

  const availableParticipants = useMemo<AvailableParticipant[]>(
    () =>
      members
        .filter((m) => m.detailItem?.id != null)
        .map((m) => ({
          id: m.detailItem!.id as number,
          name: m.name,
          roleId: m.roleId ?? null,
          roleName: m.categories,
        })),
    [members],
  )

  const participantIds = useMemo(
    () => members.filter((m) => m.detailItem?.id != null).map((m) => String(m.detailItem!.id)),
    [members],
  )

  const participantRoleIds = useMemo(
    () => Array.from(new Set(members.filter((m) => m.roleId != null).map((m) => m.roleId!))),
    [members],
  )

  return (
    <>
      <Team9
        title={title}
        description={description}
        categories={categories}
        members={members}
        eventId={eventId}
        itemLabel="participant"
        publicFormUrlBase="/participant-register"
        toolbar={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSendEmailOpen(true)}
              disabled={!organizationId}
            >
              Send emails
            </Button>
            <Button
              size="sm"
              onClick={() => setGenerateDesignOpen(true)}
              disabled={!organizationId}
            >
              Generate design
            </Button>
          </div>
        }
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
      <GenerateWithPrevemaDrawer
        open={generateDesignOpen}
        onOpenChange={setGenerateDesignOpen}
        participantIds={participantIds}
        organizationId={organizationId}
        participantRoleIds={participantRoleIds}
        availableParticipants={availableParticipants}
      />
      {organizationId && (
        <BulkEmailDrawer
          open={sendEmailOpen}
          onOpenChange={setSendEmailOpen}
          participantIds={participantIds}
          organizationId={organizationId}
          entityType="participant"
        />
      )}
    </>
  )
}
