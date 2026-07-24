'use client'

import { createContext, useContext, useEffect, useState } from 'react'
import { SearchIcon, InfoIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'

const EventsSearchContext = createContext('')

/** Read the current events search query — set by EventsPageShell's header search toggle. */
export function useEventsSearchQuery() {
  return useContext(EventsSearchContext)
}

interface EventsPageShellProps {
  title: string
  description?: string
  tooltip?: string
  children: React.ReactNode
}

export function EventsPageShell({ title, description, tooltip, children }: EventsPageShellProps) {
  const [searchQuery, setSearchQuery] = useState('')
  const [isSearchOpen, setIsSearchOpen] = useState(false)

  useEffect(() => {
    if (isSearchOpen) {
      const input = document.getElementById('events-search') as HTMLInputElement | null
      input?.focus()
    } else {
      setSearchQuery('')
    }
  }, [isSearchOpen])

  return (
    <EventsSearchContext.Provider value={searchQuery}>
      <div className="flex items-start justify-between gap-4 border-b-2 pb-4">
        <div>
          <div className="flex flex-row gap-3">
            <h1 className="text-2xl font-bold">{title}</h1>
            {tooltip && (
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger>
                    <InfoIcon />
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>{tooltip}</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            )}
          </div>
          {description && <p className="text-muted-foreground">{description}</p>}
        </div>
        <div className="flex items-center gap-2">
          <div
            className={cn(
              'flex items-center overflow-hidden transition-all duration-300 ease-out',
              isSearchOpen ? 'w-64' : 'w-0',
            )}
          >
            <Input
              id="events-search"
              placeholder="Search events"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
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
      {children}
    </EventsSearchContext.Provider>
  )
}
