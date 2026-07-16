# Table-style PageHeader redesign

## Problem

`dash/components/page-header.tsx` is the shared header used by six table/listing
pages under `dash/` (Participant Roles, Partner Types, Participants, Partners —
both global and event-scoped variants). It renders a breadcrumb trail, a title,
and up to two action buttons via a `PageHeaderProps` API of
`{ title, breadcrumbs, backLink, actions, primaryAction, secondaryAction }`.

We want a new visual style (reference: Monday.com "My Work" header) — title +
info icon, a generic icon-actions slot, an optional tab row, and a toolbar row
combining a "New item"-style primary button with the page's filter controls —
applied everywhere `PageHeader` is used today.

## Goals

- Redesign `page-header.tsx` in place (same import path) to the new visual style.
- Migrate all 6 existing callers to the new prop API with no functional
  regressions: the "Generate with Prevema" flow (disabled + tooltip states),
  the "More options" dropdown linking to Partner Types / Participant Roles,
  and every page's filter/search/count row must keep working exactly as today.
- Support an optional tab row for future reuse, even though no current page
  needs more than one tab.

## Non-goals

- No new views (no actual Calendar view, no "Date view" dropdown equivalent).
- No change to table logic, columns, filtering behavior, or data fetching on
  any of the 6 pages — only how their header is composed.
- Breadcrumb navigation is dropped (screenshot has none); not replaced with
  anything else in this change.

## Design

### Component API (`dash/components/page-header.tsx`)

```ts
interface ActionButton {
  label: string
  href?: string
  onClick?: () => void
  disabled?: boolean
  tooltip?: string
}

interface TabItem {
  label: string
  href: string
  active?: boolean
}

interface MoreMenuItem {
  label: string
  href: string
}

interface PageHeaderProps {
  title: string
  description?: string        // renders an (i) icon with tooltip next to the title
  headerActions?: ReactNode   // generic slot next to the title (top-right icons); unused today
  moreMenu?: MoreMenuItem[]   // renders a (⋮) dropdown of links, only when provided
  tabs?: TabItem[]            // optional underlined tab row; omitted when not provided
  newAction?: ActionButton    // solid primary Button (shadcn `Button`, variant="default")
  rainbowAction?: ActionButton // RainbowButton w/ disabled+tooltip support (unchanged behavior)
  toolbar?: ReactNode         // arbitrary content rendered after the action buttons in the toolbar row
}
```

Removed: `breadcrumbs`, `backLink`, `actions` (all either unused or superseded
by `headerActions`/`moreMenu`/`toolbar`).

### Layout

1. **Title row** — `title` (large bold text) on the left, with the optional
   info icon (`description`) beside it. Right side: `headerActions`, then
   `moreMenu` rendered as a `DropdownMenu` trigger icon button if provided.
2. **Tabs row** — rendered only if `tabs` is non-empty. Simple underlined
   links; `active` is caller-supplied (no internal routing/pathname logic).
3. **Toolbar row** — left to right: `newAction` (shadcn `Button`, default
   variant), `rainbowAction` (existing `RainbowButton`, same disabled/tooltip
   behavior as today), then `toolbar` (whatever ReactNode the caller passes —
   typically the page's existing filter `Input`/`Select` row and result count
   `span`, moved here verbatim from being a sibling element).

### Migration mapping (per caller)

Old prop → New prop:
- `secondaryAction` → `newAction`
- `primaryAction` → `rainbowAction`
- hardcoded "More options" dropdown (Partner Types / Participant Roles links,
  previously always rendered when `hasDefaultActions` was true) →
  `moreMenu={[{ label: 'Partner Types', href: '/dash/partner-types' }, { label: 'Participant Roles', href: '/dash/participant-roles' }]}`,
  passed explicitly only by `ParticipantsTable.tsx` and `PartnersTable.tsx`
  (the two callers that had it before).
- The first inner `<div className="flex ...">` block below `<PageHeader />`
  in each caller (containing filter `Input`/`Select` elements and the result
  count `span`) moves into the `toolbar` prop. The table markup and pagination
  controls that follow it stay exactly where they are, as normal page content
  below `<PageHeader />`.
- `breadcrumbs` usages (currently only the two event-scoped pages,
  `events/[id]/participant-roles/ParticipantRolesTable.tsx` and
  `events/[id]/partner-types/PartnerTypesTable.tsx`) are dropped — no
  replacement.

### Affected files

- `src/app/(frontend)/dash/components/page-header.tsx` (redesigned)
- `src/app/(frontend)/dash/events/[id]/participant-roles/ParticipantRolesTable.tsx`
- `src/app/(frontend)/dash/events/[id]/partner-types/PartnerTypesTable.tsx`
- `src/app/(frontend)/dash/participant-roles/ParticipantRolesTable.tsx`
- `src/app/(frontend)/dash/partner-types/PartnerTypesTable.tsx`
- `src/app/(frontend)/dash/participants/ParticipantsTable.tsx`
- `src/app/(frontend)/dash/partners/PartnersTable.tsx`

### Testing / verification

- `npx tsc --noEmit` clean for all 7 files.
- Manually exercise (via `run`/browser) at minimum: Participant Roles (event
  and global), verifying the new item drawer still opens and the filter input
  still filters; Participants page, verifying "Generate with Prevema"
  disabled/tooltip state and the "More options" dropdown links still work.
