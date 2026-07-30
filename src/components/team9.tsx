'use client'

import {
  ArrowRight,
  Check,
  Copy,
  ExternalLink,
  MoreHorizontal,
  Plus,
  SearchIcon,
  Share2,
  Users,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

import { QuickViewDrawer } from '@/app/(frontend)/dash/components/QuickViewDrawer'
import type { QuickViewItem } from '@/app/(frontend)/dash/components/QuickViewDrawer'
import { ScrollableTabsList } from '@/components/shadcnblocks/scrollable-tabslist'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Separator } from '@/components/ui/separator'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { cn } from '@/lib/utils'

const defaultCategories = ['Engineering', 'Design', 'Marketing', 'Sales', 'Support', 'Leadership']

interface Member {
  name: string
  image: string
  role: string
  detailHref?: string
  detailItem?: QuickViewItem
  yearsOfExperience?: number
  categories: string
  roleId?: number | null
}

const defaultMembers: Member[] = [
  {
    name: 'John Smith',
    image: 'https://deifkwefumgah.cloudfront.net/shadcnblocks/block/avatar-1.webp',
    role: 'CEO',
    yearsOfExperience: 15,
    categories: 'Leadership',
  },
  {
    name: 'Sarah Johnson',
    image: 'https://deifkwefumgah.cloudfront.net/shadcnblocks/block/avatar-2.webp',
    role: 'Lead Designer',
    yearsOfExperience: 8,
    categories: 'Design',
  },
  {
    name: 'Michael Chen',
    image: 'https://deifkwefumgah.cloudfront.net/shadcnblocks/block/avatar-3.webp',
    role: 'Senior Engineer',
    yearsOfExperience: 10,
    categories: 'Engineering',
  },
  {
    name: 'Emily Brown',
    image: 'https://deifkwefumgah.cloudfront.net/shadcnblocks/block/avatar-4.webp',
    role: 'Marketing Director',
    yearsOfExperience: 12,
    categories: 'Marketing',
  },
  {
    name: 'David Wilson',
    image: 'https://deifkwefumgah.cloudfront.net/shadcnblocks/block/avatar-5.webp',
    role: 'Sales Manager',
    yearsOfExperience: 7,
    categories: 'Sales',
  },
  {
    name: 'Jessica Lee',
    image: 'https://deifkwefumgah.cloudfront.net/shadcnblocks/block/avatar-6.webp',
    role: 'Customer Success Lead',
    yearsOfExperience: 5,
    categories: 'Support',
  },
  {
    name: 'Robert Taylor',
    image: 'https://deifkwefumgah.cloudfront.net/shadcnblocks/block/avatar-7.webp',
    role: 'CTO',
    yearsOfExperience: 20,
    categories: 'Leadership',
  },
  {
    name: 'Amanda Martinez',
    image: 'https://deifkwefumgah.cloudfront.net/shadcnblocks/block/avatar-8.webp',
    role: 'Product Designer',
    yearsOfExperience: 6,
    categories: 'Design',
  },
  {
    name: 'James Anderson',
    image: 'https://deifkwefumgah.cloudfront.net/shadcnblocks/block/avatar-1.webp',
    role: 'Frontend Engineer',
    yearsOfExperience: 4,
    categories: 'Engineering',
  },
  {
    name: 'Lisa Wong',
    image: 'https://deifkwefumgah.cloudfront.net/shadcnblocks/block/avatar-2.webp',
    role: 'Marketing Specialist',
    yearsOfExperience: 3,
    categories: 'Marketing',
  },
  {
    name: 'Kevin Park',
    image: 'https://deifkwefumgah.cloudfront.net/shadcnblocks/block/avatar-3.webp',
    role: 'Sales Representative',
    yearsOfExperience: 5,
    categories: 'Sales',
  },
  {
    name: 'Rachel Green',
    image: 'https://deifkwefumgah.cloudfront.net/shadcnblocks/block/avatar-4.webp',
    role: 'Support Specialist',
    yearsOfExperience: 2,
    categories: 'Support',
  },
  {
    name: 'Thomas Wright',
    image: 'https://deifkwefumgah.cloudfront.net/shadcnblocks/block/avatar-5.webp',
    role: 'Backend Engineer',
    yearsOfExperience: 8,
    categories: 'Engineering',
  },
  {
    name: 'Michelle Kim',
    image: 'https://deifkwefumgah.cloudfront.net/shadcnblocks/block/avatar-6.webp',
    role: 'UI Designer',
    yearsOfExperience: 4,
    categories: 'Design',
  },
  {
    name: 'Daniel Garcia',
    image: 'https://deifkwefumgah.cloudfront.net/shadcnblocks/block/avatar-7.webp',
    role: 'Marketing Manager',
    yearsOfExperience: 9,
    categories: 'Marketing',
  },
  {
    name: 'Jennifer Lopez',
    image: 'https://deifkwefumgah.cloudfront.net/shadcnblocks/block/avatar-8.webp',
    role: 'Sales Director',
    yearsOfExperience: 11,
    categories: 'Sales',
  },
  {
    name: 'Andrew Wilson',
    image: 'https://deifkwefumgah.cloudfront.net/shadcnblocks/block/avatar-1.webp',
    role: 'Support Manager',
    yearsOfExperience: 6,
    categories: 'Support',
  },
  {
    name: 'Patricia Moore',
    image: 'https://deifkwefumgah.cloudfront.net/shadcnblocks/block/avatar-2.webp',
    role: 'COO',
    yearsOfExperience: 18,
    categories: 'Leadership',
  },
  {
    name: 'Ryan Thompson',
    image: 'https://deifkwefumgah.cloudfront.net/shadcnblocks/block/avatar-3.webp',
    role: 'Systems Engineer',
    yearsOfExperience: 7,
    categories: 'Engineering',
  },
  {
    name: 'Sophie Turner',
    image: 'https://deifkwefumgah.cloudfront.net/shadcnblocks/block/avatar-4.webp',
    role: 'UX Designer',
    yearsOfExperience: 5,
    categories: 'Design',
  },
  {
    name: 'Chris Evans',
    image: 'https://deifkwefumgah.cloudfront.net/shadcnblocks/block/avatar-5.webp',
    role: 'Content Marketing',
    yearsOfExperience: 4,
    categories: 'Marketing',
  },
  {
    name: 'Maria Rodriguez',
    image: 'https://deifkwefumgah.cloudfront.net/shadcnblocks/block/avatar-6.webp',
    role: 'Sales Team Lead',
    yearsOfExperience: 8,
    categories: 'Sales',
  },
  {
    name: 'Steven Clark',
    image: 'https://deifkwefumgah.cloudfront.net/shadcnblocks/block/avatar-7.webp',
    role: 'Technical Support',
    yearsOfExperience: 3,
    categories: 'Support',
  },
  {
    name: 'Elizabeth Chen',
    image: 'https://deifkwefumgah.cloudfront.net/shadcnblocks/block/avatar-8.webp',
    role: 'CFO',
    yearsOfExperience: 16,
    categories: 'Leadership',
  },
  {
    name: 'Alex Turner',
    image: 'https://deifkwefumgah.cloudfront.net/shadcnblocks/block/avatar-1.webp',
    role: 'DevOps Engineer',
    yearsOfExperience: 6,
    categories: 'Engineering',
  },
  {
    name: 'Nina Patel',
    image: 'https://deifkwefumgah.cloudfront.net/shadcnblocks/block/avatar-2.webp',
    role: 'Motion Designer',
    yearsOfExperience: 4,
    categories: 'Design',
  },
  {
    name: 'Sam Roberts',
    image: 'https://deifkwefumgah.cloudfront.net/shadcnblocks/block/avatar-3.webp',
    role: 'Cloud Engineer',
    yearsOfExperience: 5,
    categories: 'Engineering',
  },
  {
    name: 'Julia Zhang',
    image: 'https://deifkwefumgah.cloudfront.net/shadcnblocks/block/avatar-4.webp',
    role: 'Security Engineer',
    yearsOfExperience: 7,
    categories: 'Engineering',
  },
  {
    name: 'Marcus Johnson',
    image: 'https://deifkwefumgah.cloudfront.net/shadcnblocks/block/avatar-5.webp',
    role: 'Mobile Engineer',
    yearsOfExperience: 6,
    categories: 'Engineering',
  },
]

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
  /**
   * Base URL for the public registration form (e.g. "/participant-register").
   * When provided, External Link / Share / Copy links are shown next to the count
   * for the selected category, linking to `{publicFormUrlBase}/{selectedRoleId}`
   * (or `{publicFormUrlBase}/{selectedRoleId}/{eventId}` when an event is scoped).
   */
  publicFormUrlBase?: string
  /** When provided, renders this instead of the member cards — keeps the "Add new" card visible. Pass a Suspense boundary here to stream cards in. */
  cardSlot?: React.ReactNode
  /** Renders the "create new category" drawer (e.g. the participant-role or partner-type create drawer). Used for the tabs-row "Create new" entry when onCreateTab is not supplied. */
  renderCreateCategoryDrawer?: (ctx: {
    open: boolean
    onOpenChange: (open: boolean) => void
    eventId?: string
    onCreated: (item: { name: string; id: number }) => void
  }) => React.ReactNode
  /** Renders the "create new item" drawer (e.g. the participant or partner create drawer) for the "Add new {category}" card. */
  renderCreateItemDrawer?: (ctx: {
    open: boolean
    onOpenChange: (open: boolean) => void
    eventId?: string
    categoryId: number | null
    categoryName: string
    onCreated: () => void
    onSubmitting: (submitting: boolean) => void
  }) => React.ReactNode
  /** Renders a fallback create-item drawer for the "Add new {itemLabel}" card when no eventId/category
   * is selected yet (e.g. the full ParticipantForm with its own event/role pickers). When omitted,
   * falls back to navigating to the standalone create page (previous behavior). */
  renderCreateItemFallbackDrawer?: (ctx: {
    open: boolean
    onOpenChange: (open: boolean) => void
    onCreated: () => void
  }) => React.ReactNode
  /** When provided, renders a tab-style link next to "Create new" that navigates away (e.g. "Manage {event} participants"). */
  manageLink?: { href: string; label: string }
}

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
  publicFormUrlBase,
  cardSlot,
  renderCreateCategoryDrawer,
  renderCreateItemDrawer,
  renderCreateItemFallbackDrawer,
  manageLink,
}: Team9Props) => {
  const CREATE_TAB = '__create__'

  const router = useRouter()
  const [extraCategories, setExtraCategories] = useState<{ name: string; id: number }[]>([])
  const allCategories = useMemo(
    () => [
      ...categories,
      ...extraCategories.map((c) => c.name).filter((n) => !categories.includes(n)),
    ],
    [categories, extraCategories],
  )
  const [selectedCategory, setSelectedCategory] = useState<string>(allCategories[0] ?? '')
  const [createRoleOpen, setCreateRoleOpen] = useState(false)
  const handleTabChange = (value: string) => {
    if (value === CREATE_TAB) {
      if (onCreateTab) {
        onCreateTab((item) => {
          setExtraCategories((prev) => [...prev, { name: item.name, id: item.id }])
          setSelectedCategory(item.name)
          router.refresh()
        })
      } else {
        setCreateRoleOpen(true)
      }
      return
    }
    setSelectedCategory(value)
  }
  const [searchQuery, setSearchQuery] = useState('')
  const [isSearchOpen, setIsSearchOpen] = useState(false)
  const [selectedDetail, setSelectedDetail] = useState<QuickViewItem | null>(null)
  const [createParticipantOpen, setCreateParticipantOpen] = useState(false)
  const [isCreatingParticipant, setIsCreatingParticipant] = useState(false)
  const [createFallbackOpen, setCreateFallbackOpen] = useState(false)
  const [copied, setCopied] = useState(false)

  const selectedRoleId =
    members.find((m) => m.categories === selectedCategory)?.roleId ??
    extraCategories.find((c) => c.name === selectedCategory)?.id ??
    null
  useEffect(() => {
    if (isSearchOpen) {
      const input = document.getElementById('team9-search') as HTMLInputElement | null
      input?.focus()
    } else {
      setSearchQuery('')
    }
  }, [isSearchOpen, setSearchQuery])

  const filteredMembers = members.filter((member) => {
    const matchesCategory = hideCategories || selectedCategory === member.categories
    const matchesSearch =
      member.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      member.role.toLowerCase().includes(searchQuery.toLowerCase())

    return matchesCategory && matchesSearch
  })

  return (
    <section className={cn('pt-4 pb-32', className)}>
      <div className="container">
        <div className="mt-4">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            {!hideCategories && (
              <Tabs
                value={selectedCategory}
                onValueChange={handleTabChange}
                className="-mx-8 overflow-x-auto px-8"
              >
                <ScrollableTabsList className="rounded-none">
                  <TabsList className="flex h-auto justify-start gap-4 overflow-y-hidden bg-background md:flex-wrap">
                    {allCategories.map((category) => (
                      <TabsTrigger
                        key={category}
                        value={category}
                        className="relative flex flex-col items-center gap-2 overflow-visible whitespace-nowrap !shadow-none data-[state=active]:text-foreground"
                      >
                        {category}
                        <span
                          className={cn(
                            'absolute -bottom-1 h-0.5 w-full bg-primary opacity-0',
                            selectedCategory === category && 'opacity-100',
                          )}
                        />
                      </TabsTrigger>
                    ))}
                    <TabsTrigger
                      value={CREATE_TAB}
                      className="relative flex flex-col items-center gap-2 overflow-visible whitespace-nowrap !shadow-none data-[state=active]:text-foreground"
                    >
                      <span className="flex items-center gap-1">
                        <Plus className="size-3.5" />
                        Create new
                      </span>
                      <span className="absolute -bottom-1 h-0.5 w-full bg-primary opacity-0" />
                    </TabsTrigger>
                    {manageLink && (
                      <li className="relative flex flex-col items-center gap-2 overflow-visible whitespace-nowrap">
                        <Link
                          href={manageLink.href}
                          className="flex items-center gap-1 px-1 py-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
                        >
                          <Users className="size-3.5" />
                          {manageLink.label}
                          <ArrowRight className="size-3.5" />
                        </Link>
                        <span className="absolute -bottom-1 h-0.5 w-full bg-primary opacity-0" />
                      </li>
                    )}
                  </TabsList>
                </ScrollableTabsList>
              </Tabs>
            )}
            {hideCategories && manageLink && (
              <Link
                href={manageLink.href}
                className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                <Users className="size-3.5" />
                {manageLink.label}
                <ArrowRight className="size-3.5" />
              </Link>
            )}
            {publicFormUrlBase && selectedRoleId != null && (
              <div className="flex items-center gap-3 text-sm">
                <a
                  href={
                    eventId
                      ? `${publicFormUrlBase}/${selectedRoleId}/${eventId}`
                      : `${publicFormUrlBase}/${selectedRoleId}`
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-primary hover:underline"
                >
                  Public form
                  <ExternalLink className="size-3.5" />
                </a>
                <button
                  type="button"
                  onClick={async () => {
                    const url = eventId
                      ? `${window.location.origin}${publicFormUrlBase}/${selectedRoleId}/${eventId}`
                      : `${window.location.origin}${publicFormUrlBase}/${selectedRoleId}`
                    if (navigator.share) {
                      try {
                        await navigator.share({ url })
                      } catch {
                        /* cancelled */
                      }
                    } else if (navigator.clipboard) {
                      await navigator.clipboard.writeText(url)
                    }
                  }}
                  className="inline-flex items-center gap-1 text-primary hover:underline"
                >
                  <Share2 className="size-3.5" />
                  Share
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const url = eventId
                      ? `${window.location.origin}${publicFormUrlBase}/${selectedRoleId}/${eventId}`
                      : `${window.location.origin}${publicFormUrlBase}/${selectedRoleId}`
                    await navigator.clipboard.writeText(url)
                    setCopied(true)
                    setTimeout(() => setCopied(false), 2000)
                  }}
                  className="inline-flex items-center gap-1 text-primary hover:underline"
                >
                  {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
            )}
          </div>
          <div className="mt-6 flex items-center justify-between text-sm">
            <span className="text-muted-foreground">{filteredMembers.length} Participants</span>
            <div className="flex items-center gap-2">
              <div
                className={cn(
                  'flex items-center overflow-hidden transition-all duration-300 ease-out',
                  isSearchOpen ? 'w-64' : 'w-0',
                )}
              >
                <Input
                  id="team9-search"
                  placeholder="Search members"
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
              {toolbar}
            </div>
          </div>
          <div className="mt-9 grid gap-8 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            <button
              key="add-participant"
              type="button"
              onClick={() => {
                if (eventId && selectedRoleId != null) {
                  setCreateParticipantOpen(true)
                  return
                }
                if (renderCreateItemFallbackDrawer) {
                  setCreateFallbackOpen(true)
                  return
                }
                window.location.href = eventId
                  ? `/dash/participants/create?eventId=${eventId}`
                  : '/dash/participants/create'
              }}
              className="relative flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-background p-7 text-center transition-colors hover:bg-accent/50"
            >
              <div className="flex size-28 items-center justify-center rounded-full border border-border bg-muted">
                <Plus className="size-10 text-muted-foreground" />
              </div>
              <div className="mt-6">
                <p className="text-xl font-medium text-primary">
                  Add new {selectedCategory || itemLabel}
                </p>
              </div>
            </button>
            {isCreatingParticipant && (
              <div className="relative rounded-2xl border border-border bg-background p-7 text-center animate-pulse">
                <div className="mx-auto size-28 rounded-full bg-muted" />
                <div className="mt-6 flex flex-col items-center gap-2">
                  <div className="h-5 w-32 rounded-md bg-muted" />
                  <div className="h-4 w-24 rounded-md bg-muted" />
                </div>
              </div>
            )}
            {cardSlot ??
              filteredMembers.map((member, idx) => (
                <div
                  key={idx}
                  className="relative rounded-2xl border border-border bg-background p-7 text-center"
                >
                  {member.detailItem && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="absolute top-3 right-3 size-8 text-muted-foreground"
                      aria-label="View details"
                      onClick={() => setSelectedDetail(member.detailItem!)}
                    >
                      <MoreHorizontal className="size-4" />
                    </Button>
                  )}
                  <img
                    src={member.image}
                    alt={member.name}
                    className="mx-auto aspect-square size-28 rounded-full border border-border object-cover"
                  />
                  <div className="mt-6 flex flex-col justify-center">
                    {member.detailHref ? (
                      <a
                        href={member.detailHref}
                        className="text-xl font-medium text-primary hover:underline"
                      >
                        {member.name}
                      </a>
                    ) : (
                      <p className="text-xl font-medium text-primary">{member.name}</p>
                    )}
                    <p className="text-sm text-muted-foreground">{member.role}</p>
                  </div>
                  {typeof member.yearsOfExperience === 'number' && (
                    <>
                      <Separator className="my-6 bg-linear-to-r from-background via-border to-background" />
                      <p className="text-sm text-muted-foreground">
                        {member.yearsOfExperience} years of experience
                      </p>
                    </>
                  )}
                </div>
              ))}
          </div>
        </div>
      </div>
      <QuickViewDrawer item={selectedDetail} onClose={() => setSelectedDetail(null)} />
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
      {eventId &&
        selectedRoleId != null &&
        renderCreateItemDrawer?.({
          open: createParticipantOpen,
          onOpenChange: setCreateParticipantOpen,
          eventId,
          categoryId: selectedRoleId,
          categoryName: selectedCategory,
          onSubmitting: setIsCreatingParticipant,
          onCreated: () => {
            router.refresh()
            setIsCreatingParticipant(false)
          },
        })}
      {renderCreateItemFallbackDrawer?.({
        open: createFallbackOpen,
        onOpenChange: setCreateFallbackOpen,
        onCreated: () => router.refresh(),
      })}
    </section>
  )
}

export { Team9 }
