'use client'

import { useEffect, useState } from 'react'
import { SearchIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

type AssetGridToolbarProps = {
  count: number
  label: string
  searchLabel: string
  onSearchChange: (value: string) => void
}

export function AssetGridToolbar({
  count,
  label,
  searchLabel,
  onSearchChange,
}: AssetGridToolbarProps) {
  const [isSearchOpen, setIsSearchOpen] = useState(false)
  const [query, setQuery] = useState('')

  useEffect(() => {
    if (!isSearchOpen) {
      setQuery('')
      onSearchChange('')
    }
  }, [isSearchOpen, onSearchChange])

  return (
    <div className="mb-9 flex items-center justify-between text-sm">
      <span className="text-muted-foreground">{count} {label}</span>
      <div className="flex items-center gap-2">
        <div
          className={cn(
            'flex items-center overflow-hidden transition-all duration-300 ease-out',
            isSearchOpen ? 'w-64' : 'w-0',
          )}
        >
          <Input
            placeholder={searchLabel}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              onSearchChange(event.target.value)
            }}
          />
        </div>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Search"
          onClick={() => setIsSearchOpen((open) => !open)}
        >
          <SearchIcon className="size-4" />
        </Button>
      </div>
    </div>
  )
}
