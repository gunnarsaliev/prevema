# Partners Card Grid Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the `/dash/partners` table UI with the same tabbed card-grid pattern used by `/dash/participants` (event tabs, partner-type dropdown filter, card grid, QuickView drawer).

**Architecture:** Generalize the shared `Team9` grid component to accept render-prop drawer slots instead of hardcoded participant drawers. Build new partner-specific leaf components (`PartnerCard`, `PartnerTypeSelectClient`, `PartnerCardsSkeleton`) that mirror their participant counterparts exactly. Rewrite `partners/page.tsx` to match `participants/page.tsx`'s structure. Delete the now-dead table code.

**Tech Stack:** Next.js App Router (server components + client islands), TypeScript, Payload CMS, Tailwind, shadcn/ui.

## Global Constraints

- No unit-test harness exists for `dash` React components (only Playwright e2e + Payload int specs, unrelated to this area) — verify each task with `npx tsc --noEmit -p .` and `npx next lint` (scoped to touched files is fine), plus a manual read-through. Do not invent a test framework for this work.
- Match existing participant patterns exactly (copy structure/spacing/behavior) rather than inventing new UI — this is a parity change, not a redesign.
- `partnerToItem` (in `columns.tsx`) must not change its function signature or output shape — it's already correct and used by the current table.
- Do not touch `/dash/events/[id]/partners/*`, partner create/edit forms, or partner detail pages — out of scope per spec.
- Reference spec: `docs/superpowers/specs/2026-07-20-partners-card-grid-design.md`

---

### Task 1: Generalize `Team9` to accept drawer render props

**Files:**
- Modify: `src/components/team9.tsx`

**Interfaces:**
- Consumes: nothing new from other tasks.
- Produces (for Tasks 2 and 4 to consume):
  ```ts
  interface Team9Props {
    categories?: string[]
    members?: Member[]
    title?: string
    description?: string
    className?: string
    eventId?: string
    itemLabel?: string // default 'participant'
    onCreateTab?: (onCreated: (item: { name: string; id: number }) => void) => void
    hideCategories?: boolean
    toolbar?: React.ReactNode
    cardSlot?: React.ReactNode
    renderCreateCategoryDrawer?: (ctx: {
      open: boolean
      onOpenChange: (open: boolean) => void
      eventId?: string
      onCreated: (item: { name: string; id: number }) => void
    }) => React.ReactNode
    renderCreateItemDrawer?: (ctx: {
      open: boolean
      onOpenChange: (open: boolean) => void
      eventId?: string
      categoryId: number | null
      categoryName: string
      onCreated: () => void
      onSubmitting: (submitting: boolean) => void
    }) => React.ReactNode
  }
  ```

- [ ] **Step 1: Read the current file to confirm line numbers before editing**

Run: `sed -n '1,20p;236,300p;460,496p' "src/components/team9.tsx"`

This confirms the import block, the `Team9Props` interface, and the two inline drawer render sites (`CreateParticipantRoleDrawer` around the create-tab handler, `CreateParticipantDrawer` near the bottom) haven't shifted from what the spec describes.

- [ ] **Step 2: Remove the hardcoded participant drawer imports**

In `src/components/team9.tsx`, delete these two import lines:
```ts
import { CreateParticipantRoleDrawer } from '@/app/(frontend)/dash/participants/create/CreateParticipantRoleDrawer'
import { CreateParticipantDrawer } from '@/app/(frontend)/dash/participants/create/CreateParticipantDrawer'
```

- [ ] **Step 3: Add `itemLabel`, `renderCreateCategoryDrawer`, `renderCreateItemDrawer` to `Team9Props`**

Change:
```ts
interface Team9Props {
  categories?: string[]
  members?: Member[]
  title?: string
  description?: string
  className?: string
  eventId?: string
  /** When provided, replaces the built-in CreateParticipantRoleDrawer for the "Create new" tab. */
  onCreateTab?: (onCreated: (item: { name: string; id: number }) => void) => void
  /** When true, hides the inner category tabs (e.g. when an external filter handles role selection). */
  hideCategories?: boolean
  /** Extra controls rendered on the right side of the count bar. */
  toolbar?: React.ReactNode
  /** When provided, renders this instead of the member cards — keeps the "Add new" card visible. Pass a Suspense boundary here to stream cards in. */
  cardSlot?: React.ReactNode
}
```
to:
```ts
interface Team9Props {
  categories?: string[]
  members?: Member[]
  title?: string
  description?: string
  className?: string
  eventId?: string
  /** Noun used in "Add new {itemLabel}" card copy when no category is selected. Default 'participant'. */
  itemLabel?: string
  /** When provided, replaces the built-in create-category drawer for the "Create new" tab. */
  onCreateTab?: (onCreated: (item: { name: string; id: number }) => void) => void
  /** When true, hides the inner category tabs (e.g. when an external filter handles role selection). */
  hideCategories?: boolean
  /** Extra controls rendered on the right side of the count bar. */
  toolbar?: React.ReactNode
  /** When provided, renders this instead of the member cards — keeps the "Add new" card visible. Pass a Suspense boundary here to stream cards in. */
  cardSlot?: React.ReactNode
  /** Renders the "create new category" drawer (e.g. CreateParticipantRoleDrawer / CreatePartnerTypeDrawer). Used for the tabs-row "Create new" entry when onCreateTab is not supplied. */
  renderCreateCategoryDrawer?: (ctx: {
    open: boolean
    onOpenChange: (open: boolean) => void
    eventId?: string
    onCreated: (item: { name: string; id: number }) => void
  }) => React.ReactNode
  /** Renders the "create new item" drawer (e.g. CreateParticipantDrawer / CreatePartnerDrawer) for the "Add new {category}" card. */
  renderCreateItemDrawer?: (ctx: {
    open: boolean
    onOpenChange: (open: boolean) => void
    eventId?: string
    categoryId: number | null
    categoryName: string
    onCreated: () => void
    onSubmitting: (submitting: boolean) => void
  }) => React.ReactNode
}
```

- [ ] **Step 4: Destructure the new props in the `Team9` function signature**

Change:
```ts
const Team9 = ({
  categories = defaultCategories,
  members = defaultMembers,
  title = 'Meet Our Team',
  description = 'Our diverse group of professionals brings together expertise from design, engineering, and technology to deliver innovative solutions that transform ideas into reality.',
  className,
  eventId,
  onCreateTab,
  hideCategories = false,
  toolbar,
  cardSlot,
}: Team9Props) => {
```
to:
```ts
const Team9 = ({
  categories = defaultCategories,
  members = defaultMembers,
  title = 'Meet Our Team',
  description = 'Our diverse group of professionals brings together expertise from design, engineering, and technology to deliver innovative solutions that transform ideas into reality.',
  className,
  eventId,
  itemLabel = 'participant',
  onCreateTab,
  hideCategories = false,
  toolbar,
  cardSlot,
  renderCreateCategoryDrawer,
  renderCreateItemDrawer,
}: Team9Props) => {
```

- [ ] **Step 5: Update the "Add new {category}" card copy to fall back to `itemLabel`**

Change:
```tsx
              <div className="mt-6">
                <p className="text-xl font-medium text-primary">
                  Add new {selectedCategory || 'participant'}
                </p>
              </div>
```
to:
```tsx
              <div className="mt-6">
                <p className="text-xl font-medium text-primary">
                  Add new {selectedCategory || itemLabel}
                </p>
              </div>
```

- [ ] **Step 6: Replace the inline `CreateParticipantRoleDrawer` render with `renderCreateCategoryDrawer`**

Find (near the end of the component, right after `<QuickViewDrawer .../>`):
```tsx
      <CreateParticipantRoleDrawer
        eventId={eventId ? Number(eventId) : undefined}
        open={createRoleOpen}
        onOpenChange={setCreateRoleOpen}
        onCreated={(item) => {
          setExtraCategories((prev) => [...prev, { name: item.name, id: item.id }])
          setSelectedCategory(item.name)
          router.refresh()
        }}
      />
```
Replace with:
```tsx
      {renderCreateCategoryDrawer?.({
        open: createRoleOpen,
        onOpenChange: setCreateRoleOpen,
        eventId,
        onCreated: (item) => {
          setExtraCategories((prev) => [...prev, { name: item.name, id: item.id }])
          setSelectedCategory(item.name)
          router.refresh()
        },
      })}
```

- [ ] **Step 7: Replace the inline `CreateParticipantDrawer` render with `renderCreateItemDrawer`**

Find:
```tsx
      {eventId && selectedRoleId != null && (
        <CreateParticipantDrawer
          open={createParticipantOpen}
          onOpenChange={setCreateParticipantOpen}
          eventId={Number(eventId)}
          participantRoleId={selectedRoleId}
          participantRoleName={selectedCategory}
          onSubmitting={setIsCreatingParticipant}
          onCreated={() => { router.refresh(); setIsCreatingParticipant(false) }}
        />
      )}
```
Replace with:
```tsx
      {eventId &&
        selectedRoleId != null &&
        renderCreateItemDrawer?.({
          open: createParticipantOpen,
          onOpenChange: setCreateParticipantOpen,
          eventId,
          categoryId: selectedRoleId,
          categoryName: selectedCategory,
          onSubmitting: setIsCreatingParticipant,
          onCreated: () => { router.refresh(); setIsCreatingParticipant(false) },
        })}
```

- [ ] **Step 8: Verify no other reference to the removed drawer imports remains**

Run: `grep -n "CreateParticipantRoleDrawer\|CreateParticipantDrawer" "src/components/team9.tsx"`
Expected: no output (the identifiers only appear as part of doc comments if at all — there should be none left after steps 2, 6, 7).

- [ ] **Step 9: Typecheck**

Run: `cd "/Users/gunnarsaliev/Documents/projects/prevema" && npx tsc --noEmit -p . 2>&1 | grep -i "team9"`
Expected: no output yet — this task alone will produce a type error in `participants/page.tsx` callers only if they use `Team9` without the new required behavior; since all the new props are optional, `tsc` should report nothing new from `team9.tsx` itself. If it reports errors from `team9.tsx`, fix them before proceeding.

- [ ] **Step 10: Commit**

```bash
cd "/Users/gunnarsaliev/Documents/projects/prevema"
git add src/components/team9.tsx
git commit -m "$(cat <<'EOF'
refactor: generalize Team9 to accept create-drawer render props

Removes Team9's hardcoded dependency on CreateParticipantRoleDrawer/
CreateParticipantDrawer so the shared grid component can be reused by
non-participant domains (e.g. partners) without importing participant-
specific drawers.
EOF
)"
```

---

### Task 2: Update participants call site to pass the new render props

**Files:**
- Modify: `src/app/(frontend)/dash/participants/page.tsx`

**Interfaces:**
- Consumes: `Team9Props.itemLabel`, `Team9Props.renderCreateCategoryDrawer`, `Team9Props.renderCreateItemDrawer` from Task 1.
- Produces: no new exports — this task only restores participants page behavior after Task 1's refactor.

- [ ] **Step 1: Read the current `<Team9 ...>` usage**

Run: `sed -n '1,20p;160,186p' "src/app/(frontend)/dash/participants/page.tsx"`

- [ ] **Step 2: Add the two drawer imports**

In `src/app/(frontend)/dash/participants/page.tsx`, add after the existing `import { MemberCard } from './MemberCard'` line:
```ts
import { CreateParticipantRoleDrawer } from './create/CreateParticipantRoleDrawer'
import { CreateParticipantDrawer } from './create/CreateParticipantDrawer'
```

- [ ] **Step 3: Pass `itemLabel` and the two render props to `<Team9 ...>`**

Change:
```tsx
        <Team9
          categories={[]}
          members={[]}
          eventId={eventId}
          hideCategories
          toolbar={
            roles.length > 0 ? (
              <RoleSelectClient roles={roles} selectedRoleId={roleId} />
            ) : undefined
          }
          cardSlot={
            <Suspense key={`${eventId}-${roleId}`} fallback={<ParticipantCardsSkeleton />}>
              <MemberCards
                userId={userId}
                organizationIds={organizationIds}
                eventId={eventId}
                roleId={roleId}
              />
            </Suspense>
          }
        />
```
to:
```tsx
        <Team9
          categories={[]}
          members={[]}
          eventId={eventId}
          itemLabel="participant"
          hideCategories
          toolbar={
            roles.length > 0 ? (
              <RoleSelectClient roles={roles} selectedRoleId={roleId} />
            ) : undefined
          }
          cardSlot={
            <Suspense key={`${eventId}-${roleId}`} fallback={<ParticipantCardsSkeleton />}>
              <MemberCards
                userId={userId}
                organizationIds={organizationIds}
                eventId={eventId}
                roleId={roleId}
              />
            </Suspense>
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
```

- [ ] **Step 4: Typecheck**

Run: `cd "/Users/gunnarsaliev/Documents/projects/prevema" && npx tsc --noEmit -p . 2>&1 | grep -i "participants/page.tsx\|team9.tsx"`
Expected: no output.

- [ ] **Step 5: Lint**

Run: `cd "/Users/gunnarsaliev/Documents/projects/prevema" && npx next lint --file src/app/\(frontend\)/dash/participants/page.tsx --file src/components/team9.tsx 2>&1 | tail -30`
Expected: no errors (warnings pre-existing in the codebase are acceptable; do not introduce new ones).

- [ ] **Step 6: Manual smoke check**

Run: `cd "/Users/gunnarsaliev/Documents/projects/prevema" && npx next dev &` then visit `http://localhost:3000/dash/participants` in a browser (or use the `run` skill / claude-in-chrome tools if available) — confirm the page loads, event tabs work, the role dropdown works, and clicking "Add new {role}" still opens the create-participant drawer as before. Stop the dev server afterward (`kill %1` or Ctrl-C).

Expected: participants page behaves identically to before Task 1/2 (this is a pure refactor — no visible change).

- [ ] **Step 7: Commit**

```bash
cd "/Users/gunnarsaliev/Documents/projects/prevema"
git add "src/app/(frontend)/dash/participants/page.tsx"
git commit -m "$(cat <<'EOF'
refactor: wire participants page to Team9's new drawer render props

Restores participants' create-role/create-participant drawer behavior
through the render-prop slots added to Team9, now that Team9 no longer
imports participant drawers directly.
EOF
)"
```

---

### Task 3: Add `PartnerTypeSelectClient` and `PartnerCard` components

**Files:**
- Create: `src/app/(frontend)/dash/partners/PartnerTypeSelectClient.tsx`
- Create: `src/app/(frontend)/dash/partners/PartnerCard.tsx`

**Interfaces:**
- Consumes: `partnerToItem` from `src/app/(frontend)/dash/partners/columns.tsx` (existing, unchanged — `(p: Partner) => QuickViewItem`).
- Produces (for Task 5 to consume):
  ```ts
  // PartnerTypeSelectClient.tsx
  interface PartnerTypeSelectClientProps {
    types: { id: string; name: string }[]
    selectedTypeId?: string
  }
  export function PartnerTypeSelectClient(props: PartnerTypeSelectClientProps): JSX.Element

  // PartnerCard.tsx
  interface PartnerCardProps {
    name: string
    image: string | null
    typeName: string
    detailHref: string
    detailItem: QuickViewItem
  }
  export function PartnerCard(props: PartnerCardProps): JSX.Element
  ```

- [ ] **Step 1: Read `RoleSelectClient.tsx` and `MemberCard.tsx` as the templates**

Run: `cat "src/app/(frontend)/dash/participants/RoleSelectClient.tsx" "src/app/(frontend)/dash/participants/MemberCard.tsx"`

- [ ] **Step 2: Create `PartnerTypeSelectClient.tsx`**

Write `src/app/(frontend)/dash/partners/PartnerTypeSelectClient.tsx`:
```tsx
'use client'

import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

interface PartnerTypeSelectClientProps {
  types: { id: string; name: string }[]
  selectedTypeId?: string
}

export function PartnerTypeSelectClient({ types, selectedTypeId }: PartnerTypeSelectClientProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const handleChange = (value: string) => {
    const params = new URLSearchParams(searchParams.toString())
    if (value === 'all') {
      params.delete('typeId')
    } else {
      params.set('typeId', value)
    }
    router.push(`${pathname}?${params.toString()}`)
  }

  return (
    <Select value={selectedTypeId ?? 'all'} onValueChange={handleChange}>
      <SelectTrigger className="w-44">
        <SelectValue placeholder="All types" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">All types</SelectItem>
        {types.map((type) => (
          <SelectItem key={type.id} value={type.id}>
            {type.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
```

- [ ] **Step 3: Create `PartnerCard.tsx`**

Write `src/app/(frontend)/dash/partners/PartnerCard.tsx`:
```tsx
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
```

- [ ] **Step 4: Typecheck**

Run: `cd "/Users/gunnarsaliev/Documents/projects/prevema" && npx tsc --noEmit -p . 2>&1 | grep -i "PartnerTypeSelectClient\|PartnerCard.tsx"`
Expected: no output.

- [ ] **Step 5: Commit**

```bash
cd "/Users/gunnarsaliev/Documents/projects/prevema"
git add "src/app/(frontend)/dash/partners/PartnerTypeSelectClient.tsx" "src/app/(frontend)/dash/partners/PartnerCard.tsx"
git commit -m "$(cat <<'EOF'
feat: add PartnerTypeSelectClient and PartnerCard components

Mirrors RoleSelectClient and MemberCard from the participants page so
partners can use the same tabbed card-grid pattern.
EOF
)"
```

---

### Task 4: Add `PartnerCardsSkeleton` and `PartnersGridSkeleton`

**Files:**
- Create: `src/app/(frontend)/dash/partners/PartnerCardsSkeleton.tsx`
- Read (reference only, do not modify): `src/app/(frontend)/dash/participants/ParticipantsGridSkeleton.tsx`

**Interfaces:**
- Consumes: nothing.
- Produces (for Task 5 to consume): the source template has TWO exports and both are needed under partner-specific names:
  - `export function PartnerCardsSkeleton({ cards }: { cards?: number }): JSX.Element` — bare fragment of card skeletons only (renamed from the template's `ParticipantCardsSkeleton`). Used as the `Suspense` fallback *inside* `Team9`'s existing grid (`cardSlot`) — must NOT render its own page/container/grid wrapper, since `Team9` already provides that chrome.
  - `export function PartnersGridSkeleton({ cards }: { cards?: number }): JSX.Element` — full page+grid wrapper (renamed from the template's `ParticipantsGridSkeleton`). Used standalone in `loading.tsx` for the route's top-level loading state, where `Team9` isn't mounted yet.

- [ ] **Step 1: Read the participant skeleton as the template**

Run: `cat "src/app/(frontend)/dash/participants/ParticipantsGridSkeleton.tsx"`

Note it exports two functions: `ParticipantCardsSkeleton` (a bare `<>...</>` fragment of card placeholders, meant to slot inside `Team9`'s grid) and `ParticipantsGridSkeleton` (a full `<div className="pt-4 pb-32">...` page wrapper around a toolbar-row skeleton and its own card grid, used only by `participants/loading.tsx`, not by `page.tsx`'s `Suspense` fallback).

- [ ] **Step 2: Create `PartnerCardsSkeleton.tsx` with both renamed exports**

Write `src/app/(frontend)/dash/partners/PartnerCardsSkeleton.tsx` using the exact same JSX structure and content as `ParticipantsGridSkeleton.tsx`, renaming only the two exported identifiers (do not alter any markup, classNames, or default `cards` values):
- `ParticipantCardsSkeleton` → `PartnerCardsSkeleton`
- `ParticipantsGridSkeleton` → `PartnersGridSkeleton`

Both functions keep their exact existing bodies from the template — copy them verbatim except for the two renamed identifiers.

- [ ] **Step 3: Typecheck**

Run: `cd "/Users/gunnarsaliev/Documents/projects/prevema" && npx tsc --noEmit -p . 2>&1 | grep -i "PartnerCardsSkeleton\|PartnersGridSkeleton"`
Expected: no output.

- [ ] **Step 4: Commit**

```bash
cd "/Users/gunnarsaliev/Documents/projects/prevema"
git add "src/app/(frontend)/dash/partners/PartnerCardsSkeleton.tsx"
git commit -m "feat: add PartnerCardsSkeleton and PartnersGridSkeleton mirroring ParticipantsGridSkeleton"
```

---

### Task 5: Rewrite `partners/page.tsx` and add `partners/loading.tsx`

**Files:**
- Modify: `src/app/(frontend)/dash/partners/page.tsx`
- Modify: `src/app/(frontend)/dash/partners/loading.tsx`
- Read (reference only): `src/app/(frontend)/dash/participants/page.tsx`

**Interfaces:**
- Consumes:
  - `getTwDashPartners(userId, organizationIds, eventId)` from `./data` (existing, unchanged).
  - `getCachedPartnerTypes(organizationIds)` from `@/lib/cached-queries` (existing — verify exact signature in Step 1).
  - `getTwDashEvents(userId, organizationIds)` from `../events/data` (existing, already used).
  - `getCachedUserOrgIds` from `@/lib/cached-queries` (existing, already used).
  - `EventTabsShell` from `../participants/Team9WithEventCreate` (existing, generic).
  - `Team9` from `@/components/team9`, with `itemLabel`, `renderCreateCategoryDrawer`, `renderCreateItemDrawer` from Task 1.
  - `PartnerTypeSelectClient` from `./PartnerTypeSelectClient` (Task 3).
  - `PartnerCard` from `./PartnerCard` (Task 3).
  - `PartnerCardsSkeleton` from `./PartnerCardsSkeleton` (Task 4).
  - `partnerToItem` from `./columns` (existing, unchanged — still exported after Task 6 removes only `makeColumns`).
  - `CreatePartnerTypeDrawer` from `./create/CreatePartnerTypeDrawer` (existing).
  - `CreatePartnerDrawer` from `./create/CreatePartnerDrawer` (existing).
  - `mediaUrl`-equivalent logic (inline, since `mediaUrl`/`relationName` live in `columns.tsx` as non-exported helpers — re-implement locally in `page.tsx`, matching their existing behavior).
- Produces: nothing new exported — `page.tsx` is a route entry point.

- [ ] **Step 1: Confirm `getCachedPartnerTypes`'s exact signature**

Run: `sed -n '360,400p' "src/lib/cached-queries.ts"`

Confirm the parameter list and return shape (each item should have at least `id` and `name`, matching `getCachedParticipantRoles`'s shape used in `participants/page.tsx`). Note the exact field names for use in Step 3.

- [ ] **Step 2: Confirm `partnerToItem`'s import path and `Partner`/`Media`/`PartnerType` type shapes still used**

Run: `sed -n '1,20p;49,103p' "src/app/(frontend)/dash/partners/columns.tsx"`

Confirm `partnerToItem(p: Partner): QuickViewItem` and note the `relationName`/`mediaUrl` helper logic (used for the card's logo/type in the new `PartnerCards` server component below).

- [ ] **Step 3: Rewrite `src/app/(frontend)/dash/partners/page.tsx`**

Replace the entire file with:
```tsx
import { Suspense } from 'react'
import { headers as getHeaders } from 'next/headers'
import { redirect } from 'next/navigation'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { getCachedUserOrgIds, getCachedPartnerTypes } from '@/lib/cached-queries'
import { getTwDashPartners } from './data'
import { getTwDashEvents } from '../events/data'
import type { Metadata } from 'next'
import { EventTabsShell } from '../participants/Team9WithEventCreate'
import { Team9 } from '@/components/team9'
import { PartnerTypeSelectClient } from './PartnerTypeSelectClient'
import { PartnerCard } from './PartnerCard'
import { PartnerCardsSkeleton } from './PartnerCardsSkeleton'
import { partnerToItem } from './columns'
import { CreatePartnerTypeDrawer } from './create/CreatePartnerTypeDrawer'
import { CreatePartnerDrawer } from './create/CreatePartnerDrawer'
import type { Partner, PartnerType, Media } from '@/payload-types'
import { PageHeader } from '@/components/layout/page-header'

export const metadata: Metadata = {
  title: 'All Partners',
}

function getTypeId(partner: Partner): number | null {
  const type = partner.partnerType
  return typeof type === 'object' && type !== null ? (type as PartnerType).id : Number(type)
}

function getTypeName(partner: Partner): string {
  const type = partner.partnerType
  return typeof type === 'object' && type !== null ? (type as PartnerType).name : String(type)
}

function getLogoUrl(partner: Partner): string | null {
  const logo = partner.companyLogo
  if (typeof logo === 'object' && logo !== null && 'url' in logo) {
    return (logo as Media).url ?? partner.companyLogoUrl ?? null
  }
  return partner.companyLogoUrl ?? null
}

async function PartnerCards({
  userId,
  organizationIds,
  eventId,
  typeId,
}: {
  userId: number
  organizationIds: number[]
  eventId?: string
  typeId?: string
}) {
  const partners = await getTwDashPartners(userId, organizationIds, eventId)

  const filtered = typeId
    ? partners.filter((p) => String(getTypeId(p)) === typeId)
    : partners

  return (
    <>
      {filtered.map((partner) => (
        <PartnerCard
          key={partner.id}
          name={partner.companyName}
          image={getLogoUrl(partner)}
          typeName={getTypeName(partner)}
          detailHref={`/dash/partners/${partner.id}`}
          detailItem={partnerToItem(partner)}
        />
      ))}
    </>
  )
}

export default async function AllPartnersPage({
  searchParams,
}: {
  searchParams: Promise<{ eventId?: string; typeId?: string }>
}) {
  const { eventId, typeId } = await searchParams

  const headers = await getHeaders()
  const payload = await getPayload({ config: await config })
  const { user } = await payload.auth({ headers })
  if (!user) redirect('/admin/login')

  const userId = typeof user.id === 'number' ? user.id : Number(user.id)
  const organizationIds = await getCachedUserOrgIds(userId)

  const [partnerTypes, events] = await Promise.all([
    getCachedPartnerTypes(organizationIds),
    getTwDashEvents(userId, organizationIds),
  ])

  const types = partnerTypes.map((t) => ({ id: String(t.id), name: (t as PartnerType).name }))

  return (
    <>
      <PageHeader
        title="All Partners"
        description="Browse partners grouped by their type."
        tooltip="All partners across events"
      />
      <EventTabsShell
        eventId={eventId}
        events={events.map((e) => ({ id: String(e.id), name: e.name }))}
        organizationNumericId={organizationIds[0] ?? null}
      >
        <Team9
          categories={[]}
          members={[]}
          eventId={eventId}
          itemLabel="partner"
          hideCategories
          toolbar={
            types.length > 0 ? (
              <PartnerTypeSelectClient types={types} selectedTypeId={typeId} />
            ) : undefined
          }
          cardSlot={
            <Suspense key={`${eventId}-${typeId}`} fallback={<PartnerCardsSkeleton />}>
              <PartnerCards
                userId={userId}
                organizationIds={organizationIds}
                eventId={eventId}
                typeId={typeId}
              />
            </Suspense>
          }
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
      </EventTabsShell>
    </>
  )
}
```

- [ ] **Step 4: Rewrite `src/app/(frontend)/dash/partners/loading.tsx`**

Read the current content first: `cat "src/app/(frontend)/dash/partners/loading.tsx"`.

Replace it with a version mirroring `src/app/(frontend)/dash/participants/loading.tsx` (read that file too: `cat "src/app/(frontend)/dash/participants/loading.tsx"`), swapping the participant skeleton import/component (`ParticipantsGridSkeleton`) for `PartnersGridSkeleton` (the full-page wrapper export from Task 4 — not `PartnerCardsSkeleton`, which is the bare-fragment export already used inside `page.tsx`'s `Suspense` fallback). Match its exact structure (page-level loading skeleton wrapping the grid skeleton) — do not invent new markup.

- [ ] **Step 5: Typecheck**

Run: `cd "/Users/gunnarsaliev/Documents/projects/prevema" && npx tsc --noEmit -p . 2>&1 | grep -i "partners/page.tsx\|partners/loading.tsx"`
Expected: no output. If `PartnerType` isn't exported from `@/payload-types`, adjust the import to the actual generated type name (check with `grep -n "export interface PartnerType" src/payload-types.ts`) before re-running.

- [ ] **Step 6: Lint**

Run: `cd "/Users/gunnarsaliev/Documents/projects/prevema" && npx next lint --file "src/app/(frontend)/dash/partners/page.tsx" --file "src/app/(frontend)/dash/partners/loading.tsx" 2>&1 | tail -30`
Expected: no new errors.

- [ ] **Step 7: Manual smoke check**

Run: `cd "/Users/gunnarsaliev/Documents/projects/prevema" && npx next dev &`, then visit `http://localhost:3000/dash/partners`. Confirm:
- Event tabs render at the top and switching events updates the grid.
- The partner-type dropdown filters the grid via `?typeId=`.
- Cards show logo/fallback avatar, company name (linking to `/dash/partners/{id}`), and partner type.
- Clicking the overflow menu on a card opens the QuickView drawer with the same fields the old table's quick view showed (contact person, email, field of expertise, website, event, status badge, About section).
- "Add new partner" card opens `CreatePartnerDrawer` when an event + type are selected, or navigates to `/dash/partners/create` otherwise (same fallback behavior as participants' "Add new participant").
- "Create new" tab (in the type... — note: type-tabs are hidden via `hideCategories`, so this specific tab won't appear; only the event tabs' "+ New event" entry should be visible, which should still work).

Stop the dev server afterward.

- [ ] **Step 8: Commit**

```bash
cd "/Users/gunnarsaliev/Documents/projects/prevema"
git add "src/app/(frontend)/dash/partners/page.tsx" "src/app/(frontend)/dash/partners/loading.tsx"
git commit -m "$(cat <<'EOF'
feat: rewrite partners page as a tabbed card grid

Replaces the partners data table with the same event-tabs + type-
dropdown + card-grid pattern used by /dash/participants, reusing the
generalized Team9 component and EventTabsShell.
EOF
)"
```

---

### Task 6: Delete dead table code

**Files:**
- Delete: `src/app/(frontend)/dash/partners/PartnersTable.tsx`
- Delete: `src/app/(frontend)/dash/partners/PartnersList.tsx`
- Delete: `src/app/(frontend)/dash/partners/PartnersListSkeleton.tsx`
- Modify: `src/app/(frontend)/dash/partners/columns.tsx` (remove `makeColumns` and now-unused imports; keep `partnerToItem` and its helpers)

**Interfaces:**
- Consumes: confirmation from Steps 1–2 that nothing outside this deletion list still imports the removed files.
- Produces: `columns.tsx` continues to export `partnerToItem(p: Partner): QuickViewItem` (used by Task 5) and nothing else.

- [ ] **Step 1: Confirm no remaining importers of the three files-to-delete**

Run:
```bash
cd "/Users/gunnarsaliev/Documents/projects/prevema"
grep -rln "PartnersTable\|PartnersDataTable\|PartnersShell" src --include="*.tsx" --include="*.ts"
grep -rln "from '.*PartnersList'" src --include="*.tsx" --include="*.ts"
grep -rln "PartnersListSkeleton" src --include="*.tsx" --include="*.ts"
```
Expected: only the files being deleted themselves show up (and possibly `events/[id]/partners/loading.tsx`, which imports `PartnersListSkeleton` — confirmed dead in the spec's investigation, but re-verify: if that file still imports `PartnersListSkeleton`, that loading.tsx must be updated in this task too, replacing its import with `PartnersGridSkeleton` from `../../../partners/PartnerCardsSkeleton` (the full-page wrapper export, matching the page-level loading role `PartnersListSkeleton` used to serve)). If `page.tsx` (rewritten in Task 5) shows up as a false-positive match for `PartnersDataTable`/`PartnersShell`, that means Task 5 wasn't fully applied — stop and re-check Task 5 first.

- [ ] **Step 2: If `events/[id]/partners/loading.tsx` still imports `PartnersListSkeleton`, update it**

Run: `cat "src/app/(frontend)/dash/events/[id]/partners/loading.tsx"`

If it contains:
```tsx
import { PartnersListSkeleton } from '../../../partners/PartnersListSkeleton'

export default function Loading() {
  return <PartnersListSkeleton />
}
```
replace with:
```tsx
import { PartnersGridSkeleton } from '../../../partners/PartnerCardsSkeleton'

export default function Loading() {
  return <PartnersGridSkeleton />
}
```
(This keeps that route's loading state functional without depending on the deleted skeleton.)

- [ ] **Step 3: Delete the three dead files**

```bash
cd "/Users/gunnarsaliev/Documents/projects/prevema"
git rm "src/app/(frontend)/dash/partners/PartnersTable.tsx"
git rm "src/app/(frontend)/dash/partners/PartnersList.tsx"
git rm "src/app/(frontend)/dash/partners/PartnersListSkeleton.tsx"
```

- [ ] **Step 4: Trim `columns.tsx` down to just `partnerToItem` and its helpers**

Run: `cat "src/app/(frontend)/dash/partners/columns.tsx"` to see current full content.

Remove the `makeColumns` function (everything from `export function makeColumns(...)` to its closing brace) and the now-unused imports that only `makeColumns` needed: `ColumnDef` from `@tanstack/react-table`, `Checkbox` from `@/components/ui/checkbox`, `Button` from `@/components/ui/button`, `DataTableColumnHeader` from `@/components/ui/data-table-column-header`, `MoreHorizontal` from `lucide-react`. Keep the `Badge` import (used by nothing after this trim — check: `partnerToItem` doesn't render JSX badges as `<Badge>`, it only builds `badges: [...]` data for `QuickViewItem`, so `Badge` import is also unused — remove it too). Keep `Partner`, `Media` type imports, the `STATUS_COLOR`/`STATUS_LABEL` consts, `relationName`, `mediaUrl`, and `partnerToItem` itself unchanged.

The final file should look like:
```tsx
'use client'

import type { Partner, Media } from '@/payload-types'
import type { QuickViewItem } from '../components/QuickViewDrawer'
import {
  UserIcon,
  EnvelopeIcon,
  BuildingOffice2Icon,
  GlobeAltIcon,
  CalendarIcon,
} from '@heroicons/react/16/solid'

const STATUS_COLOR: Record<string, 'zinc' | 'blue' | 'green' | 'red'> = {
  default: 'zinc',
  contacted: 'blue',
  confirmed: 'green',
  declined: 'red',
}

const STATUS_LABEL: Record<string, string> = {
  default: 'Default',
  contacted: 'Contacted',
  confirmed: 'Confirmed',
  declined: 'Declined',
}

function relationName(rel: unknown): string {
  if (!rel) return '—'
  if (typeof rel === 'object' && rel !== null && 'name' in rel) {
    return (rel as { name: string }).name ?? '—'
  }
  return '—'
}

function mediaUrl(value: unknown): string | null {
  if (!value) return null
  if (typeof value === 'object' && value !== null && 'url' in value) {
    return (value as Media).url ?? null
  }
  return null
}

export function partnerToItem(p: Partner): QuickViewItem {
  const logoUrl = mediaUrl(p.companyLogo) ?? p.companyLogoUrl ?? null
  const typeName = relationName(p.partnerType)
  const tierName = relationName(p.tier)
  const eventName = relationName(p.event)

  const badges: NonNullable<QuickViewItem['badges']> = []
  if (p.status)
    badges.push({
      label: STATUS_LABEL[p.status] ?? p.status,
      color: STATUS_COLOR[p.status] ?? 'zinc',
    })
  if (typeName !== '—') badges.push({ label: typeName, color: 'zinc' })
  if (tierName !== '—') badges.push({ label: tierName, color: 'zinc' })

  const fields: QuickViewItem['fields'] = []
  if (p.contactPerson)
    fields.push({
      icon: <UserIcon className="size-4 fill-zinc-400 dark:fill-zinc-500" />,
      text: p.contactPerson,
    })
  if (p.contactEmail)
    fields.push({
      icon: <EnvelopeIcon className="size-4 fill-zinc-400 dark:fill-zinc-500" />,
      text: p.contactEmail,
    })
  if (p.fieldOfExpertise)
    fields.push({
      icon: <BuildingOffice2Icon className="size-4 fill-zinc-400 dark:fill-zinc-500" />,
      text: p.fieldOfExpertise,
    })
  if (p.companyWebsiteUrl)
    fields.push({
      icon: <GlobeAltIcon className="size-4 fill-zinc-400 dark:fill-zinc-500" />,
      text: p.companyWebsiteUrl,
    })
  if (eventName !== '—')
    fields.push({
      icon: <CalendarIcon className="size-4 fill-zinc-400 dark:fill-zinc-500" />,
      text: eventName,
    })

  const sections: QuickViewItem['sections'] = []
  if (p.companyDescription) sections.push({ title: 'About', content: p.companyDescription })

  return {
    id: p.id,
    title: p.companyName,
    imageUrl: logoUrl,
    badges,
    fields,
    sections,
    detailHref: `/dash/partners/${p.id}`,
  }
}
```
Note: the `'use client'` directive is no longer strictly required (no hooks/browser APIs used), but keep it as-is to avoid an unrelated behavioral change — removing it is out of scope for this task.

- [ ] **Step 5: Typecheck the whole project**

Run: `cd "/Users/gunnarsaliev/Documents/projects/prevema" && npx tsc --noEmit -p . 2>&1 | grep -i "partners\|team9\|columns.tsx"`
Expected: no output.

- [ ] **Step 6: Full project typecheck (no filter) to catch anything missed**

Run: `cd "/Users/gunnarsaliev/Documents/projects/prevema" && npx tsc --noEmit -p . 2>&1 | tail -40`
Expected: no errors (or only pre-existing errors unrelated to this change — compare against a `git stash` baseline if unsure).

- [ ] **Step 7: Lint the touched files**

Run: `cd "/Users/gunnarsaliev/Documents/projects/prevema" && npx next lint --file "src/app/(frontend)/dash/partners/columns.tsx" --file "src/app/(frontend)/dash/events/[id]/partners/loading.tsx" 2>&1 | tail -30`
Expected: no new errors.

- [ ] **Step 8: Commit**

```bash
cd "/Users/gunnarsaliev/Documents/projects/prevema"
git add -A "src/app/(frontend)/dash/partners" "src/app/(frontend)/dash/events/[id]/partners/loading.tsx"
git status
git commit -m "$(cat <<'EOF'
refactor: delete dead partners table code

PartnersTable.tsx, PartnersList.tsx, and PartnersListSkeleton.tsx are
no longer referenced now that /dash/partners uses the card-grid
pattern. Trims columns.tsx down to partnerToItem (still used by the
new PartnerCard), removing the now-dead makeColumns table config.
EOF
)"
```

---

### Task 7: Final end-to-end verification

**Files:** none (verification only).

**Interfaces:** none.

- [ ] **Step 1: Full typecheck**

Run: `cd "/Users/gunnarsaliev/Documents/projects/prevema" && npx tsc --noEmit -p .`
Expected: exits 0 (or only pre-existing unrelated errors — compare against `git log` history / a clean `main` baseline if any appear).

- [ ] **Step 2: Full lint**

Run: `cd "/Users/gunnarsaliev/Documents/projects/prevema" && npx next lint`
Expected: no new errors introduced by this branch's diff.

- [ ] **Step 3: Manual browser walkthrough of both pages side by side**

Run: `cd "/Users/gunnarsaliev/Documents/projects/prevema" && npx next dev &`

Visit `http://localhost:3000/dash/participants` and `http://localhost:3000/dash/partners` in turn. Confirm both:
- Render event tabs identically in style/behavior.
- Render a type/role dropdown filter identically in style/behavior.
- Render cards in the same grid layout (2/3/4 columns responsive).
- Card overflow menu opens the QuickView drawer with correct data.
- "Add new X" card works (opens drawer when event+type/role selected, otherwise navigates to the create page).
- No console errors in the browser devtools on either page.

Stop the dev server afterward.

- [ ] **Step 4: Confirm git status is clean and all commits are present**

Run: `cd "/Users/gunnarsaliev/Documents/projects/prevema" && git log --oneline -8 && git status`
Expected: working tree clean, and the 6 commits from Tasks 1–6 are present on top of the design-doc commit.

- [ ] **Step 5: Report completion to the user**

Summarize what changed (partners page now uses the card-grid pattern, table code deleted, participants page unaffected behaviorally) and hand back for review — do not push or open a PR unless asked.
