# Partners page: table → card grid (matching Participants)

## Goal

Replace the `/dash/partners` table UI (`PartnersTable.tsx`) with the same tabbed
card-grid pattern already used by `/dash/participants`: event tabs at the top,
a partner-type dropdown filter, and a responsive card grid where each card
opens a QuickView drawer. Visually and structurally, `/dash/partners` should
become the partners analogue of `/dash/participants`.

## Current state (participants, the reference pattern)

- `participants/page.tsx` — server component. Fetches events + participant
  roles, renders `PageHeader`, wraps everything in `EventTabsShell` (event
  tabs), then renders `Team9` with `hideCategories` (Team9's own category-tab
  row is hidden), passing a `RoleSelectClient` dropdown as `toolbar` and a
  `Suspense`-wrapped `MemberCards` server component as `cardSlot`.
- `Team9WithEventCreate.tsx` — exports `EventTabsShell`: renders the event tab
  row, handles the "+ New event" tab (opens `CreateEventDrawer`), and pushes
  `?eventId=` on selection. Already domain-agnostic.
- `RoleSelectClient.tsx` — dropdown that pushes `?roleId=` on selection.
  Trivial, generic shape (`{id, name}[]`).
- `Team9` (`src/components/team9.tsx`) — renders the grid shell: search box,
  count line, "Add new {category}" card, and `cardSlot` (or `filteredMembers`
  fallback). Currently **hardcoded to participants**: imports
  `CreateParticipantRoleDrawer` and `CreateParticipantDrawer` directly, and
  the "add new" card always reads "Add new {selectedCategory}".
- `MemberCard.tsx` — one card: avatar, name (link to detail page), role,
  overflow-menu button that opens `QuickViewDrawer`.
- `getCachedParticipantRoles` — cached role list per org, analogous to the
  existing `getCachedPartnerTypes` for partners.

## Changes

### 1. Generalize `Team9` (`src/components/team9.tsx`)

Remove the hardcoded imports of `CreateParticipantRoleDrawer` and
`CreateParticipantDrawer`. Replace the two places they're rendered with
render-prop slots:

```ts
interface Team9Props {
  // ...existing props...
  itemLabel?: string // default 'participant' — used for "Add new {itemLabel}" card copy
  renderCreateItemDrawer?: (ctx: {
    open: boolean
    onOpenChange: (open: boolean) => void
    eventId?: string
    categoryId: number | null
    categoryName: string
    onCreated: () => void
    onSubmitting: (submitting: boolean) => void
  }) => React.ReactNode
  renderCreateCategoryDrawer?: (ctx: {
    open: boolean
    onOpenChange: (open: boolean) => void
    eventId?: string
    onCreated: (item: { name: string; id: number }) => void
  }) => React.ReactNode
}
```

- The "Add new {selectedCategory}" card copy becomes
  `Add new ${selectedCategory || itemLabel}`.
- Where Team9 currently renders `<CreateParticipantRoleDrawer .../>` inline,
  it instead calls `renderCreateCategoryDrawer?.({...})` (only when
  `onCreateTab` is not supplied — same gating as today).
- Where it currently renders `<CreateParticipantDrawer .../>` inline, it
  calls `renderCreateItemDrawer?.({...})`.
- No behavior change for existing callers once they pass the equivalent
  render props — `team9.tsx` no longer imports anything from
  `dash/participants/create/*`.

### 2. Participants call site (`participants/page.tsx`)

Passes:
```tsx
itemLabel="participant"
renderCreateCategoryDrawer={(ctx) => <CreateParticipantRoleDrawer eventId={...} {...ctx} />}
renderCreateItemDrawer={(ctx) => <CreateParticipantDrawer
  eventId={Number(ctx.eventId)}
  participantRoleId={ctx.categoryId!}
  participantRoleName={ctx.categoryName}
  open={ctx.open} onOpenChange={ctx.onOpenChange}
  onCreated={ctx.onCreated} onSubmitting={ctx.onSubmitting}
/>}
```
No visible/behavioral change to the participants page.

### 3. New partners components (mirroring participants 1:1)

- **`partners/PartnerCard.tsx`** — copy of `MemberCard.tsx`: logo/avatar,
  company name (link to `/dash/partners/{id}`), partner type as subtitle,
  overflow menu opening `QuickViewDrawer`. Uses the existing `partnerToItem`
  (from `columns.tsx`, see below) to build the `QuickViewItem`.
- **`partners/PartnerTypeSelectClient.tsx`** — copy of `RoleSelectClient.tsx`
  with `roleId` → `typeId` query param.
- **`partners/page.tsx`** — rewritten to mirror `participants/page.tsx`:
  fetch `events` + `getCachedPartnerTypes(organizationIds)`, render
  `PageHeader`, wrap in `EventTabsShell` (imported from
  `../participants/Team9WithEventCreate`, reused as-is — it's already
  generic), render `Team9` with `hideCategories`, `toolbar` =
  `PartnerTypeSelectClient`, `cardSlot` = `Suspense`-wrapped `PartnerCards`
  server component (new, mirrors `MemberCards`: calls `getTwDashPartners`,
  filters by `typeId` client-side same as participants filters by `roleId`),
  and the two render-prop drawers:
  `renderCreateCategoryDrawer` → `CreatePartnerTypeDrawer`,
  `renderCreateItemDrawer` → `CreatePartnerDrawer`, `itemLabel="partner"`.

`partnerToItem` stays in `columns.tsx` (renamed import site only — the
function itself doesn't move) since it has no dependency on the table.

### 4. Deletions (confirmed dead after the rewrite)

- `partners/PartnersTable.tsx`
- `partners/PartnersList.tsx`
- `partners/PartnersListSkeleton.tsx`
- `partners/loading.tsx` → replaced with a skeleton mirroring
  `ParticipantsGridSkeleton.tsx` (new `PartnerCardsSkeleton` in a renamed/kept
  skeleton file).
- `columns.tsx` — keep only `partnerToItem`; delete `makeColumns` and the
  `@tanstack/react-table`/`Checkbox`/`DataTableColumnHeader` imports it pulled
  in, since no table remains.

Not touched: `partners/by-event/[[...slug]]/page.tsx` (pure redirect, unrelated
to the table), `partners/create/*`, `partners/[id]/*`.

## Data flow (unchanged shape, mirrors participants)

`getTwDashPartners(userId, organizationIds, eventId)` already exists and is
reused verbatim. `getCachedPartnerTypes(organizationIds)` already exists
(mirrors `getCachedParticipantRoles`) and is now actually wired into the page.

## Out of scope

- No changes to `/dash/events/[id]/partners/*` (separate per-event partners
  view with its own `partners-grid.tsx`, currently mock data — untouched).
- No changes to partner create/edit forms or detail pages.
- No changes to `CreatePartnerDrawer`/`CreatePartnerTypeDrawer` internals.
