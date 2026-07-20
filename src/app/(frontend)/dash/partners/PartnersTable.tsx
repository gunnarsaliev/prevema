'use client'

import { useMemo, useState, useCallback, useEffect, useTransition } from 'react'
import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import {
  ColumnFiltersState,
  SortingState,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { QuickViewDrawer } from '../components/QuickViewDrawer'
import type { QuickViewItem } from '../components/QuickViewDrawer'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { makeColumns } from './columns'
import type { Partner } from '@/payload-types'
import PageHeader from '../components/page-header'
import { Skeleton } from '@/components/ui/skeleton'

export interface EventOption {
  id: string
  name: string
}

// ---------------------------------------------------------------------------
// PartnersShell — renders the event-select toolbar immediately; children
// (the data table wrapped in Suspense) render below.
// ---------------------------------------------------------------------------

interface PartnersShellProps {
  events: EventOption[]
  selectedEventId?: string
  children: React.ReactNode
}

export function PartnersShell({ events, selectedEventId, children }: PartnersShellProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const [optimisticEventId, setOptimisticEventId] = useState<string | null>(null)
  const [, startTransition] = useTransition()

  // Clear optimistic state once the real URL has caught up.
  useEffect(() => {
    if (optimisticEventId !== null && optimisticEventId === (selectedEventId ?? 'all')) {
      setOptimisticEventId(null)
    }
  }, [selectedEventId, optimisticEventId])

  const activeEventId = optimisticEventId ?? selectedEventId ?? 'all'

  const handleEventChange = useCallback(
    (value: string) => {
      setOptimisticEventId(value)
      const params = new URLSearchParams(searchParams.toString())
      if (value === 'all') {
        params.delete('eventId')
      } else {
        params.set('eventId', value)
      }
      startTransition(() => {
        router.push(`${pathname}?${params.toString()}`)
      })
    },
    [router, pathname, searchParams],
  )

  return (
    <>
      {events.length > 0 && (
        <div className="mt-4">
          <Select value={activeEventId} onValueChange={handleEventChange}>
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
        </div>
      )}
      {children}
    </>
  )
}

// ---------------------------------------------------------------------------
// PartnersDataTable — full table with header, filters, rows, pagination,
// drawers. Receives already-fetched partners from the server component.
// ---------------------------------------------------------------------------

interface PartnersDataTableProps {
  partners: Partner[]
  events: EventOption[]
  selectedEventId?: string
}

export function PartnersDataTable({ partners }: PartnersDataTableProps) {
  const [selected, setSelected] = useState<QuickViewItem | null>(null)

  const [sorting, setSorting] = useState<SortingState>([])
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([])
  const [rowSelection, setRowSelection] = useState({})

  const columns = useMemo(() => makeColumns(setSelected), [])

  const table = useReactTable({
    data: partners,
    columns,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onRowSelectionChange: setRowSelection,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    state: { sorting, columnFilters, rowSelection },
  })

  return (
    <>
      <PageHeader
        title="All Partners"
        moreMenu={[
          { label: 'Partner Types', href: '/dash/partner-types' },
          { label: 'Participant Roles', href: '/dash/participant-roles' },
        ]}
        toolbar={
          <div className="flex flex-col gap-3 py-2 sm:flex-row sm:flex-wrap sm:items-center">
            <span className="text-sm text-muted-foreground">
              {table.getFilteredSelectedRowModel().rows.length > 0
                ? `${table.getFilteredSelectedRowModel().rows.length} of ${table.getFilteredRowModel().rows.length} selected`
                : `${table.getFilteredRowModel().rows.length} partner${table.getFilteredRowModel().rows.length !== 1 ? 's' : ''}`}
            </span>
          </div>
        }
      />

      <div className="mt-8 space-y-4">
        <div className="overflow-hidden rounded-md border">
          <Table>
            <TableHeader>
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <TableHead key={header.id}>
                      {header.isPlaceholder
                        ? null
                        : flexRender(header.column.columnDef.header, header.getContext())}
                    </TableHead>
                  ))}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {table.getRowModel().rows?.length ? (
                table.getRowModel().rows.map((row) => (
                  <TableRow key={row.id} data-state={row.getIsSelected() && 'selected'}>
                    {row.getVisibleCells().map((cell) => (
                      <TableCell key={cell.id}>
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={columns.length} className="h-24 text-center">
                    No partners found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        <div className="flex items-center justify-end gap-2">
          <span className="text-sm text-muted-foreground">
            Page {table.getState().pagination.pageIndex + 1} of {Math.max(table.getPageCount(), 1)}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
          >
            Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
          >
            Next
          </Button>
        </div>
      </div>

      <QuickViewDrawer item={selected} onClose={() => setSelected(null)} />
    </>
  )
}

// ---------------------------------------------------------------------------
// PartnersTableSkeleton — shadcn Table skeleton matching PartnersDataTable's
// column structure. Used as the Suspense fallback in page.tsx.
// ---------------------------------------------------------------------------

export function PartnersTableSkeleton({ rows = 8 }: { rows?: number }) {
  return (
    <div className="mt-8 space-y-4">
      <div className="overflow-hidden rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              {/* checkbox */}
              <TableHead className="w-10">
                <Skeleton className="h-4 w-4" />
              </TableHead>
              <TableHead>Company</TableHead>
              <TableHead>Contact</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Event</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Created</TableHead>
              <TableHead className="w-10" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {Array.from({ length: rows }).map((_, i) => (
              <TableRow key={i}>
                <TableCell>
                  <Skeleton className="h-4 w-4" />
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <Skeleton className="size-8 rounded-full" />
                    <Skeleton className="h-4 w-32" />
                  </div>
                </TableCell>
                <TableCell>
                  <Skeleton className="h-4 w-28" />
                </TableCell>
                <TableCell>
                  <Skeleton className="h-4 w-40" />
                </TableCell>
                <TableCell>
                  <Skeleton className="h-4 w-20" />
                </TableCell>
                <TableCell>
                  <Skeleton className="h-4 w-24" />
                </TableCell>
                <TableCell>
                  <Skeleton className="h-5 w-20 rounded-full" />
                </TableCell>
                <TableCell>
                  <Skeleton className="h-4 w-20" />
                </TableCell>
                <TableCell>
                  <Skeleton className="size-8 rounded" />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <div className="flex items-center justify-end gap-2">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-8 w-20" />
        <Skeleton className="h-8 w-16" />
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Backward-compat alias — keeps any existing imports of `PartnersTable`
// working without changes.
// ---------------------------------------------------------------------------
export { PartnersDataTable as PartnersTable }
