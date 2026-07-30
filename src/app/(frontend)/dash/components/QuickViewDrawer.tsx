'use client'

import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import * as Headless from '@headlessui/react'
import { XMarkIcon } from '@heroicons/react/16/solid'
import { ArrowTopRightOnSquareIcon } from '@heroicons/react/20/solid'
import { MoreHorizontal } from 'lucide-react'
import { Badge } from '@/components/catalyst/badge'
import { Button } from '@/components/catalyst/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Button as IconButton } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

export type BadgeColor =
  | 'red'
  | 'orange'
  | 'amber'
  | 'yellow'
  | 'lime'
  | 'green'
  | 'emerald'
  | 'teal'
  | 'cyan'
  | 'sky'
  | 'blue'
  | 'indigo'
  | 'violet'
  | 'purple'
  | 'fuchsia'
  | 'pink'
  | 'rose'
  | 'zinc'

export interface QuickViewField {
  icon: React.ReactNode
  text: string
}

export interface QuickViewSection {
  title: string
  content: string
}

export interface QuickViewAvatarGroup {
  label: string
  avatars: Array<{ src: string; alt?: string }>
  total?: number
  viewMoreHref?: string
  /** Shown when there are no avatars — links to a page to create the first item */
  emptyHref?: string
}

export interface QuickViewItem {
  id: string | number
  title: string
  subtitle?: string
  imageUrl?: string | null
  /** How the header image is displayed. 'contain' (default) fits logos/avatars in a padded box; 'cover' fills the full width, edge-to-edge. */
  imageFit?: 'contain' | 'cover'
  /** Drawer layout. 'header-first' (default): title/badges row, then image, then actions as stacked buttons.
   * 'image-first': image at the very top, title/badges below it, actions collapsed into a three-dot menu (View/Edit/Delete). */
  layout?: 'header-first' | 'image-first'
  badges?: Array<{ label: string; color: BadgeColor; icon?: React.ReactNode }>
  fields?: QuickViewField[]
  sections?: QuickViewSection[]
  avatarGroups?: QuickViewAvatarGroup[]
  detailHref: string
  editHref?: string
}

interface QuickViewDrawerProps {
  item: QuickViewItem | null
  onClose: () => void
  onDelete?: (id: QuickViewItem['id']) => void
  actions?: React.ReactNode
}

const panelSpring = { type: 'spring' as const, damping: 30, stiffness: 280 }
const fadeTransition = { duration: 0.2 }

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <p className="text-xs font-semibold uppercase tracking-wide text-zinc-400 dark:text-zinc-500">
        {title}
      </p>
      <div className="text-sm/6 text-zinc-700 dark:text-zinc-300">{children}</div>
    </div>
  )
}

function AvatarGroupRow({ group }: { group: QuickViewAvatarGroup }) {
  const MAX_VISIBLE = 5
  const visible = group.avatars.slice(0, MAX_VISIBLE)
  const remaining = (group.total ?? group.avatars.length) - visible.length
  const isEmpty = group.avatars.length === 0 && (group.total ?? 0) === 0
  const isCountOnly = group.avatars.length === 0 && (group.total ?? 0) > 0

  return (
    <div className="space-y-1.5">
      <p className="text-xs font-semibold uppercase tracking-wide text-zinc-400 dark:text-zinc-500">
        {group.label}
      </p>
      {isEmpty ? (
        group.emptyHref && (
          <a href={group.emptyHref} className="text-xs font-medium text-primary hover:underline">
            Add your first {group.label.toLowerCase().replace(/s$/, '')}
          </a>
        )
      ) : isCountOnly ? (
        <div className="flex items-center gap-2">
          <span className="text-sm text-zinc-700 dark:text-zinc-300">{group.total}</span>
          {group.viewMoreHref && (
            <a
              href={group.viewMoreHref}
              className="text-xs font-medium text-primary hover:underline"
            >
              View all
            </a>
          )}
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <div className="flex -space-x-2">
            {visible.map((avatar, i) => (
              <img
                key={i}
                src={avatar.src}
                alt={avatar.alt ?? ''}
                className="size-7 aspect-square rounded-full border-2 border-white object-cover dark:border-zinc-900"
              />
            ))}
            {remaining > 0 && (
              <span className="flex size-7 items-center justify-center rounded-full border-2 border-white bg-zinc-100 text-[10px] font-medium text-zinc-600 dark:border-zinc-900 dark:bg-zinc-800 dark:text-zinc-400">
                +{remaining}
              </span>
            )}
          </div>
          {group.viewMoreHref && (
            <a
              href={group.viewMoreHref}
              className="text-xs font-medium text-primary hover:underline"
            >
              View all
            </a>
          )}
        </div>
      )}
    </div>
  )
}

export function QuickViewDrawer({ item, onClose, onDelete, actions }: QuickViewDrawerProps) {
  const isOpen = item !== null

  const [displayItem, setDisplayItem] = useState<QuickViewItem | null>(null)
  useEffect(() => {
    if (item) setDisplayItem(item)
  }, [item])

  const [imageLoaded, setImageLoaded] = useState(false)
  useEffect(() => {
    setImageLoaded(false)
  }, [displayItem?.imageUrl])

  return (
    <AnimatePresence>
      {isOpen && (
        <Headless.Dialog key="quick-view-drawer" open onClose={onClose}>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={fadeTransition}
            className="fixed inset-0 bg-zinc-950/25 dark:bg-zinc-950/50"
            aria-hidden="true"
          />

          <div className="fixed inset-0 overflow-hidden">
            <div className="absolute inset-0 overflow-hidden">
              <div className="pointer-events-none fixed inset-y-0 right-0 flex max-w-full pl-10">
                <Headless.DialogPanel className="pointer-events-auto w-screen max-w-sm">
                  <motion.div
                    initial={{ x: '100%' }}
                    animate={{ x: 0 }}
                    exit={{ x: '100%' }}
                    transition={panelSpring}
                    className="flex h-full flex-col overflow-y-auto bg-white shadow-xl dark:bg-zinc-900"
                  >
                    {displayItem &&
                      (displayItem.layout === 'image-first' ? (
                        <>
                          {/* Image */}
                          <div className="relative h-48 w-full shrink-0 overflow-hidden border-b border-zinc-100 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-800/50">
                            {displayItem.imageUrl ? (
                              <>
                                {!imageLoaded && <Skeleton className="absolute inset-0" />}
                                <img
                                  src={displayItem.imageUrl}
                                  alt=""
                                  onLoad={() => setImageLoaded(true)}
                                  className={`size-full object-cover transition-opacity duration-300 ${imageLoaded ? 'opacity-100' : 'opacity-0'}`}
                                />
                              </>
                            ) : (
                              <div className="flex size-full items-center justify-center text-2xl font-medium text-zinc-400 dark:text-zinc-500">
                                {displayItem.title.charAt(0).toUpperCase()}
                              </div>
                            )}

                            <button
                              type="button"
                              onClick={onClose}
                              className="absolute top-3 right-3 z-10 rounded-md bg-white/90 p-1 text-zinc-500 hover:text-zinc-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-500 dark:bg-zinc-900/90 dark:text-zinc-400 dark:hover:text-zinc-200"
                              aria-label="Close"
                            >
                              <XMarkIcon className="size-5" />
                            </button>
                          </div>

                          {/* Header */}
                          <div className="flex items-start gap-4 border-b border-zinc-100 px-5 py-4 dark:border-zinc-800">
                            <div className="min-w-0 flex-1 space-y-1">
                              <Headless.DialogTitle className="text-sm/5 font-semibold text-zinc-950 dark:text-white">
                                <a href={displayItem.detailHref} className="hover:underline">
                                  {displayItem.title}
                                </a>
                              </Headless.DialogTitle>
                              {(displayItem.badges?.length || displayItem.subtitle) && (
                                <div className="flex flex-wrap items-center gap-2">
                                  {displayItem.badges?.map((badge, i) => (
                                    <Badge key={i} color={badge.color}>
                                      {badge.icon}
                                      {badge.label}
                                    </Badge>
                                  ))}
                                  {displayItem.subtitle && (
                                    <span className="text-xs italic text-zinc-500 dark:text-zinc-400">
                                      {displayItem.subtitle}
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>

                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <IconButton
                                  variant="ghost"
                                  size="icon"
                                  className="size-8 shrink-0 text-zinc-500 dark:text-zinc-400"
                                  aria-label="More options"
                                >
                                  <MoreHorizontal className="size-4" />
                                </IconButton>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem asChild>
                                  <a href={displayItem.detailHref}>View</a>
                                </DropdownMenuItem>
                                {displayItem.editHref && (
                                  <DropdownMenuItem asChild>
                                    <a href={displayItem.editHref}>Edit</a>
                                  </DropdownMenuItem>
                                )}
                                {onDelete && (
                                  <DropdownMenuItem
                                    variant="destructive"
                                    onClick={() => onDelete(displayItem.id)}
                                  >
                                    Delete
                                  </DropdownMenuItem>
                                )}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>

                          {/* Body */}
                          <div className="flex flex-1 flex-col gap-5 px-5 pt-4 pb-5">
                            {actions}
                            {displayItem.fields && displayItem.fields.length > 0 && (
                              <dl className="space-y-2.5">
                                {displayItem.fields.map((field, i) => (
                                  <div
                                    key={i}
                                    className="flex items-start gap-2.5 text-sm/6 text-zinc-600 dark:text-zinc-400"
                                  >
                                    <span className="mt-0.5 shrink-0">{field.icon}</span>
                                    <dd>{field.text}</dd>
                                  </div>
                                ))}
                              </dl>
                            )}

                            {displayItem.sections && displayItem.sections.length > 0 && (
                              <>
                                <hr className="border-zinc-100 dark:border-zinc-800" />
                                <div className="space-y-4">
                                  {displayItem.sections.map((section, i) => (
                                    <Section key={i} title={section.title}>
                                      {section.content}
                                    </Section>
                                  ))}
                                </div>
                              </>
                            )}

                            {displayItem.avatarGroups && displayItem.avatarGroups.length > 0 && (
                              <>
                                <hr className="border-zinc-100 dark:border-zinc-800" />
                                <div className="space-y-4">
                                  {displayItem.avatarGroups.map((group, i) => (
                                    <AvatarGroupRow key={i} group={group} />
                                  ))}
                                </div>
                              </>
                            )}
                          </div>
                        </>
                      ) : (
                        <>
                          {/* Header */}
                          <div className="flex items-start gap-4 border-b border-zinc-100 px-5 py-4 dark:border-zinc-800">
                            <div className="min-w-0 flex-1 space-y-1">
                              <Headless.DialogTitle className="text-sm/5 font-semibold text-zinc-950 dark:text-white">
                                {displayItem.title}
                              </Headless.DialogTitle>
                              {(displayItem.badges?.length || displayItem.subtitle) && (
                                <div className="flex flex-wrap items-center gap-2">
                                  {displayItem.badges?.map((badge, i) => (
                                    <Badge key={i} color={badge.color}>
                                      {badge.icon}
                                      {badge.label}
                                    </Badge>
                                  ))}
                                  {displayItem.subtitle && (
                                    <span className="text-xs italic text-zinc-500 dark:text-zinc-400">
                                      {displayItem.subtitle}
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>

                            <button
                              type="button"
                              onClick={onClose}
                              className="shrink-0 rounded-md p-1 text-zinc-400 hover:text-zinc-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-500 dark:hover:text-zinc-300"
                              aria-label="Close"
                            >
                              <XMarkIcon className="size-5" />
                            </button>
                          </div>

                          {/* Image */}
                          {displayItem.imageUrl &&
                            (displayItem.imageFit === 'cover' ? (
                              <div className="relative h-48 w-full shrink-0 overflow-hidden border-b border-zinc-100 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-800/50">
                                {!imageLoaded && <Skeleton className="absolute inset-0" />}
                                <img
                                  src={displayItem.imageUrl}
                                  alt=""
                                  onLoad={() => setImageLoaded(true)}
                                  className={`size-full object-cover transition-opacity duration-300 ${imageLoaded ? 'opacity-100' : 'opacity-0'}`}
                                />
                              </div>
                            ) : (
                              <div className="relative flex h-32 w-full shrink-0 items-center justify-center overflow-hidden border-b border-zinc-100 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-800/50">
                                {!imageLoaded && <Skeleton className="absolute inset-0" />}
                                <img
                                  src={displayItem.imageUrl}
                                  alt=""
                                  onLoad={() => setImageLoaded(true)}
                                  className={`max-h-full max-w-full object-contain transition-opacity duration-300 ${imageLoaded ? 'opacity-100' : 'opacity-0'}`}
                                />
                              </div>
                            ))}

                          {/* Body */}
                          <div className="flex flex-1 flex-col gap-5 px-5 pt-4 pb-5">
                            {actions}
                            {displayItem.fields && displayItem.fields.length > 0 && (
                              <dl className="space-y-2.5">
                                {displayItem.fields.map((field, i) => (
                                  <div
                                    key={i}
                                    className="flex items-start gap-2.5 text-sm/6 text-zinc-600 dark:text-zinc-400"
                                  >
                                    <span className="mt-0.5 shrink-0">{field.icon}</span>
                                    <dd>{field.text}</dd>
                                  </div>
                                ))}
                              </dl>
                            )}

                            {displayItem.sections && displayItem.sections.length > 0 && (
                              <>
                                <hr className="border-zinc-100 dark:border-zinc-800" />
                                <div className="space-y-4">
                                  {displayItem.sections.map((section, i) => (
                                    <Section key={i} title={section.title}>
                                      {section.content}
                                    </Section>
                                  ))}
                                </div>
                              </>
                            )}

                            {displayItem.avatarGroups && displayItem.avatarGroups.length > 0 && (
                              <>
                                <hr className="border-zinc-100 dark:border-zinc-800" />
                                <div className="space-y-4">
                                  {displayItem.avatarGroups.map((group, i) => (
                                    <AvatarGroupRow key={i} group={group} />
                                  ))}
                                </div>
                              </>
                            )}

                            <div className="mt-auto flex flex-col gap-2 pt-2">
                              {displayItem.editHref && (
                                <Button href={displayItem.editHref} className="w-full">
                                  Edit
                                </Button>
                              )}
                              <Button href={displayItem.detailHref} className="w-full">
                                <ArrowTopRightOnSquareIcon className="size-4" />
                                View full details
                              </Button>
                              {onDelete && (
                                <Button
                                  plain
                                  onClick={() => onDelete(displayItem.id)}
                                  className="w-full text-red-600 dark:text-red-400"
                                >
                                  Delete
                                </Button>
                              )}
                            </div>
                          </div>
                        </>
                      ))}
                  </motion.div>
                </Headless.DialogPanel>
              </div>
            </div>
          </div>
        </Headless.Dialog>
      )}
    </AnimatePresence>
  )
}
