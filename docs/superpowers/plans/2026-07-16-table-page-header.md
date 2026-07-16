# Table-style PageHeader Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redesign the shared `dash/components/page-header.tsx` to a title + tabs + toolbar layout (per `docs/superpowers/specs/2026-07-16-table-page-header-design.md`) and migrate all 6 of its current callers to the new prop API with no functional regressions.

**Architecture:** One presentational component (`page-header.tsx`) exposes `title`, `description`, `headerActions`, `moreMenu`, `tabs`, `newAction`, `rainbowAction`, `toolbar`. Each of the 6 caller files does a mechanical prop rename (`secondaryAction`→`newAction`, `primaryAction`→`rainbowAction`) and moves its existing filter/count `<div>` into the new `toolbar` prop. No table, column, or data-fetching logic changes anywhere.

**Tech Stack:** Next.js App Router (client components), Tailwind, shadcn/ui (`Button`, `Tooltip`, `DropdownMenu`), `RainbowButton`, `@iconify/react`, `lucide-react`, Vitest + `@testing-library/react` (integration tests under `tests/int/`).

## Global Constraints

- Import path for the component stays `.../components/page-header` (relative depth varies per caller) — do not rename the file or move it.
- `breadcrumbs` and `backLink` props are removed entirely; do not re-add them.
- The "Generate with Prevema" behavior (disabled state + tooltip text when no rows selected) must be pixel-identical in behavior — same RainbowButton, same disabled/tooltip semantics.
- The "More options" dropdown must keep linking to `/dash/partner-types` and `/dash/participant-roles` exactly as today, only on `ParticipantsTable.tsx` and `PartnersTable.tsx`.
- No new dependencies — use only `lucide-react`, `@iconify/react`, and existing `@/components/ui/*` primitives already present in the repo.

---

### Task 1: Write failing tests for the new PageHeader API

**Files:**
- Create: `tests/int/components/page-header.int.spec.tsx`

**Interfaces:**
- Consumes: nothing yet — this test file imports `PageHeader` (default export) plus its prop types from `@/app/(frontend)/dash/components/page-header`, which do not exist yet in this shape. The test intentionally fails to compile/run until Task 2 lands.
- Produces: nothing for later tasks; this is the regression harness Task 2 must satisfy.

- [ ] **Step 1: Write the test file**

```tsx
import { render, screen, fireEvent } from '@testing-library/react'
import PageHeader from '@/app/(frontend)/dash/components/page-header'

describe('PageHeader', () => {
  it('renders the title', () => {
    render(<PageHeader title="Participant Roles" />)
    expect(screen.getByRole('heading', { name: 'Participant Roles' })).toBeInTheDocument()
  })

  it('does not render an info icon when no description is given', () => {
    render(<PageHeader title="Participant Roles" />)
    expect(screen.queryByLabelText('More info')).not.toBeInTheDocument()
  })

  it('renders an info icon when a description is given', () => {
    render(<PageHeader title="Participant Roles" description="Roles scoped to this event" />)
    expect(screen.getByLabelText('More info')).toBeInTheDocument()
  })

  it('renders newAction as a link when href is given', () => {
    render(<PageHeader title="Participants" newAction={{ label: '+ Add New', href: '/dash/participants/create' }} />)
    const link = screen.getByRole('link', { name: '+ Add New' })
    expect(link).toHaveAttribute('href', '/dash/participants/create')
  })

  it('calls onClick when newAction button is clicked', () => {
    const onClick = vi.fn()
    render(<PageHeader title="Participants" newAction={{ label: '+ Add New', onClick }} />)
    fireEvent.click(screen.getByRole('button', { name: '+ Add New' }))
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('renders rainbowAction disabled and does not fire onClick when clicked', () => {
    const onClick = vi.fn()
    render(
      <PageHeader
        title="Participants"
        rainbowAction={{
          label: 'Generate with Prevema',
          onClick,
          disabled: true,
          tooltip: 'Select participants first',
        }}
      />,
    )
    const button = screen.getByRole('button', { name: /Generate with Prevema/i })
    expect(button).toBeDisabled()
    fireEvent.click(button)
    expect(onClick).not.toHaveBeenCalled()
  })

  it('calls onClick when an enabled rainbowAction is clicked', () => {
    const onClick = vi.fn()
    render(
      <PageHeader title="Participants" rainbowAction={{ label: 'Generate with Prevema', onClick }} />,
    )
    fireEvent.click(screen.getByRole('button', { name: /Generate with Prevema/i }))
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('renders tabs with the active one marked current', () => {
    render(
      <PageHeader
        title="My Work"
        tabs={[
          { label: 'Table', href: '/dash/work', active: true },
          { label: 'Calendar', href: '/dash/work/calendar' },
        ]}
      />,
    )
    expect(screen.getByRole('link', { name: 'Table' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Calendar' })).not.toHaveAttribute('aria-current')
  })

  it('renders the moreMenu trigger when moreMenu items are given', () => {
    render(
      <PageHeader
        title="All Participants"
        moreMenu={[{ label: 'Partner Types', href: '/dash/partner-types' }]}
      />,
    )
    expect(screen.getByLabelText('More options')).toBeInTheDocument()
  })

  it('does not render the moreMenu trigger when no moreMenu is given', () => {
    render(<PageHeader title="All Participants" />)
    expect(screen.queryByLabelText('More options')).not.toBeInTheDocument()
  })

  it('renders arbitrary toolbar content', () => {
    render(<PageHeader title="Participant Roles" toolbar={<span>3 participant roles</span>} />)
    expect(screen.getByText('3 participant roles')).toBeInTheDocument()
  })
})
```

- [ ] **Step 2: Run the test file to verify it fails**

Run: `pnpm run test:int -- page-header`
Expected: FAIL — either a type/import error (props like `newAction`/`rainbowAction`/`moreMenu`/`tabs`/`description` don't exist on the current `PageHeaderProps`) or missing elements (`getByLabelText('More info')` / `getByLabelText('More options')` not found), since the component hasn't been redesigned yet.

- [ ] **Step 3: Commit**

```bash
git add tests/int/components/page-header.int.spec.tsx
git commit -m "test: add failing coverage for redesigned PageHeader API"
```

---

### Task 2: Implement the redesigned PageHeader component

**Files:**
- Modify: `src/app/(frontend)/dash/components/page-header.tsx` (full rewrite)

**Interfaces:**
- Produces (used by Tasks 3–8):
  - `export interface ActionButton { label: string; href?: string; onClick?: () => void; disabled?: boolean; tooltip?: string }`
  - `export interface TabItem { label: string; href: string; active?: boolean }`
  - `export interface MoreMenuItem { label: string; href: string }`
  - `export default function PageHeader(props: { title: string; description?: string; headerActions?: ReactNode; moreMenu?: MoreMenuItem[]; tabs?: TabItem[]; newAction?: ActionButton; rainbowAction?: ActionButton; toolbar?: ReactNode }): JSX.Element`

- [ ] **Step 1: Replace the component implementation**

Replace the entire contents of `src/app/(frontend)/dash/components/page-header.tsx` with:

```tsx
'use client'

import { ReactNode } from 'react'
import Link from 'next/link'
import { Info } from 'lucide-react'
import { Icon } from '@iconify/react'
import { RainbowButton } from '@/components/ui/rainbow-button'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

export interface ActionButton {
  label: string
  href?: string
  onClick?: () => void
  disabled?: boolean
  tooltip?: string
}

export interface TabItem {
  label: string
  href: string
  active?: boolean
}

export interface MoreMenuItem {
  label: string
  href: string
}

interface PageHeaderProps {
  title: string
  description?: string
  headerActions?: ReactNode
  moreMenu?: MoreMenuItem[]
  tabs?: TabItem[]
  newAction?: ActionButton
  rainbowAction?: ActionButton
  toolbar?: ReactNode
}

function RainbowActionButton({ action }: { action: ActionButton }) {
  if (action.disabled) {
    const button = (
      <RainbowButton disabled aria-disabled="true" onClick={(e) => e.preventDefault()}>
        <Icon icon="mingcute:ai-fill" className="mr-2 size-4" />
        {action.label}
      </RainbowButton>
    )
    if (!action.tooltip) return button
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <span tabIndex={0} className="inline-block">
              {button}
            </span>
          </TooltipTrigger>
          <TooltipContent side="bottom">{action.tooltip}</TooltipContent>
        </Tooltip>
      </TooltipProvider>
    )
  }
  if (action.href) {
    return (
      <RainbowButton asChild>
        <Link href={action.href}>
          <Icon icon="mingcute:ai-fill" className="mr-2 size-4" />
          {action.label}
        </Link>
      </RainbowButton>
    )
  }
  return (
    <RainbowButton onClick={action.onClick}>
      <Icon icon="mingcute:ai-fill" className="mr-2 size-4" />
      {action.label}
    </RainbowButton>
  )
}

function NewActionButton({ action }: { action: ActionButton }) {
  if (action.href) {
    return (
      <Button asChild disabled={action.disabled}>
        <Link href={action.href}>{action.label}</Link>
      </Button>
    )
  }
  return (
    <Button onClick={action.onClick} disabled={action.disabled}>
      {action.label}
    </Button>
  )
}

export default function PageHeader({
  title,
  description,
  headerActions,
  moreMenu,
  tabs,
  newAction,
  rainbowAction,
  toolbar,
}: PageHeaderProps) {
  const showTabs = Boolean(tabs && tabs.length > 0)
  const showMoreMenu = Boolean(moreMenu && moreMenu.length > 0)
  const showToolbar = Boolean(newAction || rainbowAction || toolbar)

  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-2">
          <h2 className="text-2xl/7 font-bold text-gray-900 sm:truncate sm:text-3xl sm:tracking-tight dark:text-white">
            {title}
          </h2>
          {description && (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span
                    tabIndex={0}
                    aria-label="More info"
                    className="text-gray-400 dark:text-gray-500"
                  >
                    <Info className="size-4" />
                  </span>
                </TooltipTrigger>
                <TooltipContent side="bottom">{description}</TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
        </div>
        {(headerActions || showMoreMenu) && (
          <div className="flex shrink-0 items-center gap-2">
            {headerActions}
            {showMoreMenu && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="inline-flex items-center rounded-md p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-700 dark:text-gray-400 dark:hover:bg-white/10 dark:hover:text-white"
                    aria-label="More options"
                  >
                    <Icon icon="heroicons:ellipsis-vertical" className="size-5" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {moreMenu!.map((item) => (
                    <DropdownMenuItem key={item.href} asChild>
                      <Link href={item.href}>{item.label}</Link>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        )}
      </div>

      {showTabs && (
        <nav className="mt-4 border-b border-gray-200 dark:border-white/10">
          <ul className="-mb-px flex gap-6">
            {tabs!.map((tab) => (
              <li key={tab.href}>
                <Link
                  href={tab.href}
                  aria-current={tab.active ? 'page' : undefined}
                  className={`inline-block border-b-2 py-2 text-sm font-medium ${
                    tab.active
                      ? 'border-primary text-gray-900 dark:text-white'
                      : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300'
                  }`}
                >
                  {tab.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}

      {showToolbar && (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          {newAction && <NewActionButton action={newAction} />}
          {rainbowAction && <RainbowActionButton action={rainbowAction} />}
          {toolbar && <div className="min-w-0 flex-1">{toolbar}</div>}
        </div>
      )}
    </div>
  )
}
```

- [ ] **Step 2: Run the test file to verify it passes**

Run: `pnpm run test:int -- page-header`
Expected: PASS — all 10 tests from Task 1 green.

- [ ] **Step 3: Type-check**

Run: `npx tsc --noEmit -p tsconfig.json 2>&1 | grep -i "page-header"`
Expected: no output (the component itself compiles clean; callers still on the old API will show errors here — that's expected until Tasks 3–8 land, so this grep is only checking `page-header.tsx` itself).

- [ ] **Step 4: Commit**

```bash
git add src/app/\(frontend\)/dash/components/page-header.tsx
git commit -m "feat: redesign PageHeader to title/tabs/toolbar layout"
```

---

### Task 3: Migrate `events/[id]/participant-roles/ParticipantRolesTable.tsx`

**Files:**
- Modify: `src/app/(frontend)/dash/events/[id]/participant-roles/ParticipantRolesTable.tsx`
- Modify: `src/app/(frontend)/dash/events/[id]/participant-roles/page.tsx`

**Interfaces:**
- Consumes: `PageHeader` props from Task 2 (`newAction`, `toolbar`).

- [ ] **Step 1: Drop the now-unused `eventName` prop from the page**

In `src/app/(frontend)/dash/events/[id]/participant-roles/page.tsx`, change:

```tsx
  return (
    <ParticipantRolesTable
      participantRoles={participantRoles as ParticipantRole[]}
      eventId={eventId}
      eventName={event.name}
    />
  )
```

to:

```tsx
  return (
    <ParticipantRolesTable
      participantRoles={participantRoles as ParticipantRole[]}
      eventId={eventId}
    />
  )
```

`event` is still used above for the `notFound()` check, so no other change is needed in this file.

- [ ] **Step 2: Update the table component's props and header usage**

In `src/app/(frontend)/dash/events/[id]/participant-roles/ParticipantRolesTable.tsx`, change the function signature from:

```tsx
export function ParticipantRolesTable({
  participantRoles,
  eventId,
  eventName,
}: {
  participantRoles: ParticipantRole[]
  eventId: string
  eventName: string
}) {
```

to:

```tsx
export function ParticipantRolesTable({
  participantRoles,
  eventId,
}: {
  participantRoles: ParticipantRole[]
  eventId: string
}) {
```

Then replace:

```tsx
      <PageHeader
        title="Participant Roles"
        breadcrumbs={[
          { label: 'Events', href: '/dash/events' },
          { label: eventName, href: `/dash/events/${eventId}` },
          { label: 'Participant Roles', href: `/dash/events/${eventId}/participant-roles`, isCurrent: true },
        ]}
        secondaryAction={{
          label: '+ Add New',
          onClick: () => setCreateOpen(true),
        }}
      />
      <div className="mt-8 space-y-4">
        <div className="flex flex-col gap-3 py-2 sm:flex-row sm:items-center">
          <Input
            placeholder="Filter by name…"
            value={(table.getColumn('name')?.getFilterValue() as string) ?? ''}
            onChange={(e) => table.getColumn('name')?.setFilterValue(e.target.value)}
            className="w-full sm:max-w-xs"
          />
          <span className="text-sm text-muted-foreground sm:ml-auto">
            {table.getFilteredRowModel().rows.length} participant role
            {table.getFilteredRowModel().rows.length !== 1 ? 's' : ''}
          </span>
        </div>

        <div className="overflow-hidden rounded-md border">
```

with:

```tsx
      <PageHeader
        title="Participant Roles"
        newAction={{
          label: '+ Add New',
          onClick: () => setCreateOpen(true),
        }}
        toolbar={
          <div className="flex flex-col gap-3 py-2 sm:flex-row sm:items-center">
            <Input
              placeholder="Filter by name…"
              value={(table.getColumn('name')?.getFilterValue() as string) ?? ''}
              onChange={(e) => table.getColumn('name')?.setFilterValue(e.target.value)}
              className="w-full sm:max-w-xs"
            />
            <span className="text-sm text-muted-foreground sm:ml-auto">
              {table.getFilteredRowModel().rows.length} participant role
              {table.getFilteredRowModel().rows.length !== 1 ? 's' : ''}
            </span>
          </div>
        }
      />
      <div className="mt-8 space-y-4">
        <div className="overflow-hidden rounded-md border">
```

- [ ] **Step 3: Type-check**

Run: `npx tsc --noEmit -p tsconfig.json 2>&1 | grep -i "events/\[id\]/participant-roles"`
Expected: no output.

- [ ] **Step 4: Commit**

```bash
git add "src/app/(frontend)/dash/events/[id]/participant-roles/ParticipantRolesTable.tsx" "src/app/(frontend)/dash/events/[id]/participant-roles/page.tsx"
git commit -m "refactor: migrate event Participant Roles page to new PageHeader"
```

---

### Task 4: Migrate `events/[id]/partner-types/PartnerTypesTable.tsx`

**Files:**
- Modify: `src/app/(frontend)/dash/events/[id]/partner-types/PartnerTypesTable.tsx`
- Modify: `src/app/(frontend)/dash/events/[id]/partner-types/page.tsx`

**Interfaces:**
- Consumes: same `PageHeader` props as Task 3.

- [ ] **Step 1: Drop the now-unused `eventName` prop from the page**

In `src/app/(frontend)/dash/events/[id]/partner-types/page.tsx`, change:

```tsx
  return (
    <PartnerTypesTable
      partnerTypes={partnerTypes as PartnerType[]}
      eventId={eventId}
      eventName={event.name}
    />
  )
```

to:

```tsx
  return (
    <PartnerTypesTable
      partnerTypes={partnerTypes as PartnerType[]}
      eventId={eventId}
    />
  )
```

- [ ] **Step 2: Update the table component's props and header usage**

In `src/app/(frontend)/dash/events/[id]/partner-types/PartnerTypesTable.tsx`, change the function signature from:

```tsx
export function PartnerTypesTable({
  partnerTypes,
  eventId,
  eventName,
}: {
  partnerTypes: PartnerType[]
  eventId: string
  eventName: string
}) {
```

to:

```tsx
export function PartnerTypesTable({
  partnerTypes,
  eventId,
}: {
  partnerTypes: PartnerType[]
  eventId: string
}) {
```

Then replace:

```tsx
      <PageHeader
        title="Partner Types"
        breadcrumbs={[
          { label: 'Events', href: '/dash/events' },
          { label: eventName, href: `/dash/events/${eventId}` },
          { label: 'Partner Types', href: `/dash/events/${eventId}/partner-types`, isCurrent: true },
        ]}
        secondaryAction={{
          label: '+ Add New',
          onClick: () => setCreateOpen(true),
        }}
      />
      <div className="mt-8 space-y-4">
        <div className="flex flex-col gap-3 py-2 sm:flex-row sm:items-center">
          <Input
            placeholder="Filter by name…"
            value={(table.getColumn('name')?.getFilterValue() as string) ?? ''}
            onChange={(e) => table.getColumn('name')?.setFilterValue(e.target.value)}
            className="w-full sm:max-w-xs"
          />
          <span className="text-sm text-muted-foreground sm:ml-auto">
            {table.getFilteredRowModel().rows.length} partner type
            {table.getFilteredRowModel().rows.length !== 1 ? 's' : ''}
          </span>
        </div>

        <div className="overflow-hidden rounded-md border">
```

with:

```tsx
      <PageHeader
        title="Partner Types"
        newAction={{
          label: '+ Add New',
          onClick: () => setCreateOpen(true),
        }}
        toolbar={
          <div className="flex flex-col gap-3 py-2 sm:flex-row sm:items-center">
            <Input
              placeholder="Filter by name…"
              value={(table.getColumn('name')?.getFilterValue() as string) ?? ''}
              onChange={(e) => table.getColumn('name')?.setFilterValue(e.target.value)}
              className="w-full sm:max-w-xs"
            />
            <span className="text-sm text-muted-foreground sm:ml-auto">
              {table.getFilteredRowModel().rows.length} partner type
              {table.getFilteredRowModel().rows.length !== 1 ? 's' : ''}
            </span>
          </div>
        }
      />
      <div className="mt-8 space-y-4">
        <div className="overflow-hidden rounded-md border">
```

- [ ] **Step 3: Type-check**

Run: `npx tsc --noEmit -p tsconfig.json 2>&1 | grep -i "events/\[id\]/partner-types"`
Expected: no output.

- [ ] **Step 4: Commit**

```bash
git add "src/app/(frontend)/dash/events/[id]/partner-types/PartnerTypesTable.tsx" "src/app/(frontend)/dash/events/[id]/partner-types/page.tsx"
git commit -m "refactor: migrate event Partner Types page to new PageHeader"
```

---

### Task 5: Migrate `dash/participant-roles/ParticipantRolesTable.tsx` (global)

**Files:**
- Modify: `src/app/(frontend)/dash/participant-roles/ParticipantRolesTable.tsx`

**Interfaces:**
- Consumes: same `PageHeader` props as Task 3.

- [ ] **Step 1: Replace the header block**

Replace:

```tsx
      <PageHeader
        title="Participant Roles"
        secondaryAction={{
          label: '+ Add New',
          onClick: () => setCreateOpen(true),
        }}
      />
      <div className="mt-8 space-y-4">
        <div className="flex flex-col gap-3 py-2 sm:flex-row sm:items-center">
          <Input
            placeholder="Filter by name…"
            value={(table.getColumn('name')?.getFilterValue() as string) ?? ''}
            onChange={(e) => table.getColumn('name')?.setFilterValue(e.target.value)}
            className="w-full sm:max-w-xs"
          />
          <span className="text-sm text-muted-foreground sm:ml-auto">
            {table.getFilteredRowModel().rows.length} participant role
            {table.getFilteredRowModel().rows.length !== 1 ? 's' : ''}
          </span>
        </div>

        <div className="overflow-hidden rounded-md border">
```

with:

```tsx
      <PageHeader
        title="Participant Roles"
        newAction={{
          label: '+ Add New',
          onClick: () => setCreateOpen(true),
        }}
        toolbar={
          <div className="flex flex-col gap-3 py-2 sm:flex-row sm:items-center">
            <Input
              placeholder="Filter by name…"
              value={(table.getColumn('name')?.getFilterValue() as string) ?? ''}
              onChange={(e) => table.getColumn('name')?.setFilterValue(e.target.value)}
              className="w-full sm:max-w-xs"
            />
            <span className="text-sm text-muted-foreground sm:ml-auto">
              {table.getFilteredRowModel().rows.length} participant role
              {table.getFilteredRowModel().rows.length !== 1 ? 's' : ''}
            </span>
          </div>
        }
      />
      <div className="mt-8 space-y-4">
        <div className="overflow-hidden rounded-md border">
```

- [ ] **Step 2: Type-check**

Run: `npx tsc --noEmit -p tsconfig.json 2>&1 | grep -i "dash/participant-roles/ParticipantRolesTable"`
Expected: no output.

- [ ] **Step 3: Commit**

```bash
git add "src/app/(frontend)/dash/participant-roles/ParticipantRolesTable.tsx"
git commit -m "refactor: migrate global Participant Roles page to new PageHeader"
```

---

### Task 6: Migrate `dash/partner-types/PartnerTypesTable.tsx` (global)

**Files:**
- Modify: `src/app/(frontend)/dash/partner-types/PartnerTypesTable.tsx`

**Interfaces:**
- Consumes: same `PageHeader` props as Task 3.

- [ ] **Step 1: Replace the header block**

Replace:

```tsx
      <PageHeader
        title="Partner Types"
        secondaryAction={{
          label: '+ Add New',
          onClick: () => setCreateOpen(true),
        }}
      />
      <div className="mt-8 space-y-4">
        <div className="flex flex-col gap-3 py-2 sm:flex-row sm:items-center">
          <Input
            placeholder="Filter by name…"
            value={(table.getColumn('name')?.getFilterValue() as string) ?? ''}
            onChange={(e) => table.getColumn('name')?.setFilterValue(e.target.value)}
            className="w-full sm:max-w-xs"
          />
          <span className="text-sm text-muted-foreground sm:ml-auto">
            {table.getFilteredRowModel().rows.length} partner type
            {table.getFilteredRowModel().rows.length !== 1 ? 's' : ''}
          </span>
        </div>

        <div className="overflow-hidden rounded-md border">
```

with:

```tsx
      <PageHeader
        title="Partner Types"
        newAction={{
          label: '+ Add New',
          onClick: () => setCreateOpen(true),
        }}
        toolbar={
          <div className="flex flex-col gap-3 py-2 sm:flex-row sm:items-center">
            <Input
              placeholder="Filter by name…"
              value={(table.getColumn('name')?.getFilterValue() as string) ?? ''}
              onChange={(e) => table.getColumn('name')?.setFilterValue(e.target.value)}
              className="w-full sm:max-w-xs"
            />
            <span className="text-sm text-muted-foreground sm:ml-auto">
              {table.getFilteredRowModel().rows.length} partner type
              {table.getFilteredRowModel().rows.length !== 1 ? 's' : ''}
            </span>
          </div>
        }
      />
      <div className="mt-8 space-y-4">
        <div className="overflow-hidden rounded-md border">
```

- [ ] **Step 2: Type-check**

Run: `npx tsc --noEmit -p tsconfig.json 2>&1 | grep -i "dash/partner-types/PartnerTypesTable"`
Expected: no output.

- [ ] **Step 3: Commit**

```bash
git add "src/app/(frontend)/dash/partner-types/PartnerTypesTable.tsx"
git commit -m "refactor: migrate global Partner Types page to new PageHeader"
```

---

### Task 7: Migrate `dash/participants/ParticipantsTable.tsx`

**Files:**
- Modify: `src/app/(frontend)/dash/participants/ParticipantsTable.tsx`

**Interfaces:**
- Consumes: `PageHeader` props from Task 2, including `moreMenu` and `rainbowAction`.

- [ ] **Step 1: Replace the header block and move the filter row into `toolbar`**

Replace:

```tsx
      <PageHeader
        title="All Participants"
        primaryAction={{
          label: 'Generate with Prevema',
          onClick: () => setGenerateOpen(true),
          disabled: !hasSelection,
          tooltip: !hasSelection ? 'Select participants first to generate with Prevema' : undefined,
        }}
        secondaryAction={{
          label: '+ Add New',
          onClick: () => {
            if (events.length === 0) {
              setNoEventsDialogOpen(true)
              return
            }

            router.push(
              selectedEventId
                ? `/dash/participants/create?eventId=${selectedEventId}`
                : '/dash/participants/create',
            )
          },
        }}
      />
      <Dialog open={noEventsDialogOpen} onOpenChange={setNoEventsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create an event first</DialogTitle>
            <DialogDescription>
              You need to create an event before adding a participant.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setNoEventsDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={() => router.push('/dash/events/create')}>Create event</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <div className="mt-8 space-y-4">
        <div className="flex flex-col gap-3 py-2 sm:flex-row sm:flex-wrap sm:items-center">
          {events.length > 0 && (
            <Select value={selectedEventId ?? 'all'} onValueChange={handleEventChange}>
              <SelectTrigger className="w-full sm:w-52">
                <SelectValue placeholder="All events" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All events</SelectItem>
                {events.map((e) => (
                  <SelectItem key={e.id} value={e.id}>
                    {e.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          <Input
            placeholder="Filter by name…"
            value={(table.getColumn('name')?.getFilterValue() as string) ?? ''}
            onChange={(e) => table.getColumn('name')?.setFilterValue(e.target.value)}
            className="w-full sm:max-w-xs"
          />
          <Input
            placeholder="Filter by email…"
            value={(table.getColumn('email')?.getFilterValue() as string) ?? ''}
            onChange={(e) => table.getColumn('email')?.setFilterValue(e.target.value)}
            className="w-full sm:max-w-xs"
          />
          <span className="text-sm text-muted-foreground sm:ml-auto">
            {table.getFilteredSelectedRowModel().rows.length > 0
              ? `${table.getFilteredSelectedRowModel().rows.length} of ${table.getFilteredRowModel().rows.length} selected`
              : `${table.getFilteredRowModel().rows.length} participant${table.getFilteredRowModel().rows.length !== 1 ? 's' : ''}`}
          </span>
        </div>

        <div className="overflow-hidden rounded-md border">
```

with:

```tsx
      <PageHeader
        title="All Participants"
        moreMenu={[
          { label: 'Partner Types', href: '/dash/partner-types' },
          { label: 'Participant Roles', href: '/dash/participant-roles' },
        ]}
        rainbowAction={{
          label: 'Generate with Prevema',
          onClick: () => setGenerateOpen(true),
          disabled: !hasSelection,
          tooltip: !hasSelection ? 'Select participants first to generate with Prevema' : undefined,
        }}
        newAction={{
          label: '+ Add New',
          onClick: () => {
            if (events.length === 0) {
              setNoEventsDialogOpen(true)
              return
            }

            router.push(
              selectedEventId
                ? `/dash/participants/create?eventId=${selectedEventId}`
                : '/dash/participants/create',
            )
          },
        }}
        toolbar={
          <div className="flex flex-col gap-3 py-2 sm:flex-row sm:flex-wrap sm:items-center">
            {events.length > 0 && (
              <Select value={selectedEventId ?? 'all'} onValueChange={handleEventChange}>
                <SelectTrigger className="w-full sm:w-52">
                  <SelectValue placeholder="All events" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All events</SelectItem>
                  {events.map((e) => (
                    <SelectItem key={e.id} value={e.id}>
                      {e.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            <Input
              placeholder="Filter by name…"
              value={(table.getColumn('name')?.getFilterValue() as string) ?? ''}
              onChange={(e) => table.getColumn('name')?.setFilterValue(e.target.value)}
              className="w-full sm:max-w-xs"
            />
            <Input
              placeholder="Filter by email…"
              value={(table.getColumn('email')?.getFilterValue() as string) ?? ''}
              onChange={(e) => table.getColumn('email')?.setFilterValue(e.target.value)}
              className="w-full sm:max-w-xs"
            />
            <span className="text-sm text-muted-foreground sm:ml-auto">
              {table.getFilteredSelectedRowModel().rows.length > 0
                ? `${table.getFilteredSelectedRowModel().rows.length} of ${table.getFilteredRowModel().rows.length} selected`
                : `${table.getFilteredRowModel().rows.length} participant${table.getFilteredRowModel().rows.length !== 1 ? 's' : ''}`}
            </span>
          </div>
        }
      />
      <Dialog open={noEventsDialogOpen} onOpenChange={setNoEventsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create an event first</DialogTitle>
            <DialogDescription>
              You need to create an event before adding a participant.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setNoEventsDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={() => router.push('/dash/events/create')}>Create event</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <div className="mt-8 space-y-4">
        <div className="overflow-hidden rounded-md border">
```

- [ ] **Step 2: Type-check**

Run: `npx tsc --noEmit -p tsconfig.json 2>&1 | grep -i "dash/participants/ParticipantsTable"`
Expected: no output.

- [ ] **Step 3: Commit**

```bash
git add "src/app/(frontend)/dash/participants/ParticipantsTable.tsx"
git commit -m "refactor: migrate All Participants page to new PageHeader"
```

---

### Task 8: Migrate `dash/partners/PartnersTable.tsx`

**Files:**
- Modify: `src/app/(frontend)/dash/partners/PartnersTable.tsx`

**Interfaces:**
- Consumes: `PageHeader` props from Task 2, including `moreMenu` and `rainbowAction`.

- [ ] **Step 1: Replace the header block and move the filter row into `toolbar`**

Replace:

```tsx
      <PageHeader
        title="All Partners"
        primaryAction={{
          label: 'Generate with Prevema',
          onClick: () => setGenerateOpen(true),
          disabled: !hasSelection,
          tooltip: !hasSelection ? 'Select partners first to generate with Prevema' : undefined,
        }}
        secondaryAction={{
          label: '+ Add New',
          onClick: () => {
            if (events.length === 0) {
              setNoEventsDialogOpen(true)
              return
            }

            router.push(
              selectedEventId
                ? `/dash/partners/create?eventId=${selectedEventId}`
                : '/dash/partners/create',
            )
          },
        }}
      />
      <Dialog open={noEventsDialogOpen} onOpenChange={setNoEventsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create an event first</DialogTitle>
            <DialogDescription>
              You need to create an event before adding a partner.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setNoEventsDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={() => router.push('/dash/events/create')}>Create event</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <div className="mt-8 space-y-4">
        <div className="flex flex-col gap-3 py-2 sm:flex-row sm:flex-wrap sm:items-center">
          {events.length > 0 && (
            <Select value={selectedEventId ?? 'all'} onValueChange={handleEventChange}>
              <SelectTrigger className="w-full sm:w-52">
                <SelectValue placeholder="All events" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All events</SelectItem>
                {events.map((e) => (
                  <SelectItem key={e.id} value={e.id}>
                    {e.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          <Input
            placeholder="Filter by company name…"
            value={(table.getColumn('companyName')?.getFilterValue() as string) ?? ''}
            onChange={(e) => table.getColumn('companyName')?.setFilterValue(e.target.value)}
            className="w-full sm:max-w-xs"
          />
          <Input
            placeholder="Filter by contact…"
            value={(table.getColumn('contactPerson')?.getFilterValue() as string) ?? ''}
            onChange={(e) => table.getColumn('contactPerson')?.setFilterValue(e.target.value)}
            className="w-full sm:max-w-xs"
          />
          <span className="text-sm text-muted-foreground sm:ml-auto">
            {table.getFilteredSelectedRowModel().rows.length > 0
              ? `${table.getFilteredSelectedRowModel().rows.length} of ${table.getFilteredRowModel().rows.length} selected`
              : `${table.getFilteredRowModel().rows.length} partner${table.getFilteredRowModel().rows.length !== 1 ? 's' : ''}`}
          </span>
        </div>

        <div className="overflow-hidden rounded-md border">
```

with:

```tsx
      <PageHeader
        title="All Partners"
        moreMenu={[
          { label: 'Partner Types', href: '/dash/partner-types' },
          { label: 'Participant Roles', href: '/dash/participant-roles' },
        ]}
        rainbowAction={{
          label: 'Generate with Prevema',
          onClick: () => setGenerateOpen(true),
          disabled: !hasSelection,
          tooltip: !hasSelection ? 'Select partners first to generate with Prevema' : undefined,
        }}
        newAction={{
          label: '+ Add New',
          onClick: () => {
            if (events.length === 0) {
              setNoEventsDialogOpen(true)
              return
            }

            router.push(
              selectedEventId
                ? `/dash/partners/create?eventId=${selectedEventId}`
                : '/dash/partners/create',
            )
          },
        }}
        toolbar={
          <div className="flex flex-col gap-3 py-2 sm:flex-row sm:flex-wrap sm:items-center">
            {events.length > 0 && (
              <Select value={selectedEventId ?? 'all'} onValueChange={handleEventChange}>
                <SelectTrigger className="w-full sm:w-52">
                  <SelectValue placeholder="All events" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All events</SelectItem>
                  {events.map((e) => (
                    <SelectItem key={e.id} value={e.id}>
                      {e.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            <Input
              placeholder="Filter by company name…"
              value={(table.getColumn('companyName')?.getFilterValue() as string) ?? ''}
              onChange={(e) => table.getColumn('companyName')?.setFilterValue(e.target.value)}
              className="w-full sm:max-w-xs"
            />
            <Input
              placeholder="Filter by contact…"
              value={(table.getColumn('contactPerson')?.getFilterValue() as string) ?? ''}
              onChange={(e) => table.getColumn('contactPerson')?.setFilterValue(e.target.value)}
              className="w-full sm:max-w-xs"
            />
            <span className="text-sm text-muted-foreground sm:ml-auto">
              {table.getFilteredSelectedRowModel().rows.length > 0
                ? `${table.getFilteredSelectedRowModel().rows.length} of ${table.getFilteredRowModel().rows.length} selected`
                : `${table.getFilteredRowModel().rows.length} partner${table.getFilteredRowModel().rows.length !== 1 ? 's' : ''}`}
            </span>
          </div>
        }
      />
      <Dialog open={noEventsDialogOpen} onOpenChange={setNoEventsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create an event first</DialogTitle>
            <DialogDescription>
              You need to create an event before adding a partner.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setNoEventsDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={() => router.push('/dash/events/create')}>Create event</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <div className="mt-8 space-y-4">
        <div className="overflow-hidden rounded-md border">
```

- [ ] **Step 2: Type-check**

Run: `npx tsc --noEmit -p tsconfig.json 2>&1 | grep -i "dash/partners/PartnersTable"`
Expected: no output.

- [ ] **Step 3: Commit**

```bash
git add "src/app/(frontend)/dash/partners/PartnersTable.tsx"
git commit -m "refactor: migrate All Partners page to new PageHeader"
```

---

### Task 9: Full verification

**Files:** none (verification only)

**Interfaces:** none.

- [ ] **Step 1: Full type-check**

Run: `npx tsc --noEmit -p tsconfig.json`
Expected: no errors under any `dash/` path touched by Tasks 2–8 (the pre-existing unrelated `tests/int/components/dash-breadcrumb.int.spec.tsx` jest-globals errors, if still present from before this plan, are out of scope).

- [ ] **Step 2: Full integration test run**

Run: `pnpm run test:int`
Expected: PASS, including the new `page-header.int.spec.tsx` suite and the pre-existing `dash-breadcrumb.int.spec.tsx` suite.

- [ ] **Step 3: Manual browser verification**

Use the `run` skill (or `pnpm dev` directly) to start the dev server, then in a browser:
1. Navigate to `/dash/events/<id>/participant-roles` for a real event — confirm the title renders, clicking "+ Add New" opens the create drawer, typing in the filter input filters rows, and the count text updates.
2. Navigate to `/dash/participants` — confirm "Generate with Prevema" is disabled with a tooltip when no rows are selected, becomes enabled after selecting a row, and the "⋮" more-options menu still links to `/dash/partner-types` and `/dash/participant-roles`.

Expected: both flows behave identically to before this refactor.

- [ ] **Step 4: Commit (if Step 3 required any fixes)**

Only if manual verification uncovered a bug: fix it, re-run Steps 1–3, then commit with an appropriately scoped message. If no fixes were needed, skip this step (nothing to commit).
