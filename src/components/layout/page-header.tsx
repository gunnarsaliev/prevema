'use client'

import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { InfoIcon } from 'lucide-react'

interface PageHeaderProps {
  title: string
  description?: string
  tooltip?: string
  button?: React.ReactNode
}

export function PageHeader({ title, description, tooltip, button }: PageHeaderProps) {
  return (
    <div className="flex justify-between border-b-2 pb-4">
      <div>
        <div className="flex flex-row gap-3">
          <h1 className="text-2xl font-bold">{title}</h1>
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
        </div>
        {description && <p className="text-muted-foreground">{description}</p>}
      </div>

      {button}
    </div>
  )
}
