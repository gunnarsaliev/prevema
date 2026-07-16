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
