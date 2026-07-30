'use client'

import Link from 'next/link'
import { Check, Copy, ExternalLink, MoreHorizontal, Plus, SearchIcon, Share2 } from 'lucide-react'
import { useMemo, useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { PageHeader } from '@/components/layout/page-header'

import { QuickViewDrawer } from '@/app/(frontend)/dash/components/QuickViewDrawer'
import type { QuickViewItem } from '@/app/(frontend)/dash/components/QuickViewDrawer'
import { GenerateWithPrevemaDrawer } from '@/app/(frontend)/dash/partners/GenerateWithPrevemaDrawer'
import type { AvailablePartner } from '@/app/(frontend)/dash/partners/GenerateWithPrevemaDrawer'
import { BulkEmailDrawer } from '@/components/BulkEmailDrawer'
import { CreatePartnerTypeDrawer } from '@/app/(frontend)/dash/partners/create/CreatePartnerTypeDrawer'
import { CreatePartnerDrawer } from '@/app/(frontend)/dash/partners/create/CreatePartnerDrawer'
import { ScrollableTabsList } from '@/components/shadcnblocks/scrollable-tabslist'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Separator } from '@/components/ui/separator'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { cn } from '@/lib/utils'

interface PartnerMember {
  name: string
  image: string
  role: string
  detailHref?: string
  detailItem?: QuickViewItem
  categories: string
  partnerTypeId?: number | null
  tierName?: string | null
}

interface Partners9Props {
  categories?: string[]
  members?: PartnerMember[]
  className?: string
  organizationId?: string | null
  eventId?: string
}

const Partners9 = ({
  categories = [],
  members = [],
  className,
  organizationId,
  eventId,
}: Partners9Props) => {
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
  const [createTypeOpen, setCreateTypeOpen] = useState(false)
  const [copied, setCopied] = useState(false)

  const handleTabChange = (value: string) => {
    if (value === CREATE_TAB) {
      setCreateTypeOpen(true)
      return
    }
    setSelectedCategory(value)
  }
  const [searchQuery, setSearchQuery] = useState('')
  const [isSearchOpen, setIsSearchOpen] = useState(false)
  const [selectedDetail, setSelectedDetail] = useState<QuickViewItem | null>(null)
  const [createDesignOpen, setCreateDesignOpen] = useState(false)
  const [sendEmailOpen, setSendEmailOpen] = useState(false)
  const [createPartnerOpen, setCreatePartnerOpen] = useState(false)
  const [isCreatingPartner, setIsCreatingPartner] = useState(false)

  const selectedPartnerTypeId =
    members.find((m) => m.categories === selectedCategory)?.partnerTypeId ??
    extraCategories.find((c) => c.name === selectedCategory)?.id ??
    null

  const designPartnerIds = useMemo(
    () =>
      members
        .filter((m) => m.categories === selectedCategory && m.detailItem?.id != null)
        .map((m) => String(m.detailItem!.id)),
    [members, selectedCategory],
  )
  const designPartnerTypeIds = useMemo(
    () => (selectedPartnerTypeId != null ? [selectedPartnerTypeId] : []),
    [selectedPartnerTypeId],
  )
  const availablePartners = useMemo(
    () =>
      members
        .filter((m) => m.detailItem?.id != null && m.partnerTypeId != null)
        .map<AvailablePartner>((m) => ({
          id: m.detailItem!.id as number,
          name: m.name,
          partnerTypeId: m.partnerTypeId!,
          partnerTypeName: m.categories,
        })),
    [members],
  )

  useEffect(() => {
    if (isSearchOpen) {
      const input = document.getElementById('partners9-search') as HTMLInputElement | null
      input?.focus()
    } else {
      setSearchQuery('')
    }
  }, [isSearchOpen])

  const filteredMembers = members.filter((member) => {
    const matchesCategory = selectedCategory === member.categories
    const matchesSearch =
      member.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      member.role.toLowerCase().includes(searchQuery.toLowerCase())

    return matchesCategory && matchesSearch
  })

  return (
    <>
      <PageHeader
        title="Partners"
        description="Manage partners registered for this event."
        tooltip="Partners registered for this event"
        button={
          <div className="flex items-center gap-3">
            {selectedPartnerTypeId != null && (
              <div className="flex items-center gap-3 text-sm">
                <a
                  href={`/partner-register/${selectedPartnerTypeId}`}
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
                    const url = `${window.location.origin}/partner-register/${selectedPartnerTypeId}`
                    if (navigator.share) {
                      try {
                        await navigator.share({ url })
                      } catch {
                        // ignore share cancellation / errors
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
                    const url = `${window.location.origin}/partner-register/${selectedPartnerTypeId}`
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
            <Button variant="outline" asChild>
              <Link href={`/dash/events/${eventId}/partner-types`}>Partner types</Link>
            </Button>
          </div>
        }
      />
      <section className={cn('pt-4 pb-32', className)}>
        <div className="container">
          <div className="mt-14">
            <div className="flex flex-col justify-between gap-4 md:flex-row">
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
                  </TabsList>
                </ScrollableTabsList>
              </Tabs>

              <div className="flex items-center justify-end gap-2">
                <div
                  className={cn(
                    'flex items-center overflow-hidden transition-all duration-300 ease-out',
                    isSearchOpen ? 'w-64' : 'w-0',
                  )}
                >
                  <Input
                    id="partners9-search"
                    placeholder="Search partners"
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
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSendEmailOpen(true)}
                  disabled={!organizationId}
                >
                  Send emails
                </Button>
                <Button
                  size="sm"
                  onClick={() => setCreateDesignOpen(true)}
                  disabled={!organizationId}
                >
                  {selectedCategory ? `Create ${selectedCategory} design` : 'Create design'}
                </Button>
              </div>
            </div>
            <div className="mt-6 flex items-center justify-between text-sm">
              <span className="text-muted-foreground">
                {filteredMembers.length} {selectedCategory || 'partners'}
              </span>
            </div>
            <div className="mt-9 grid gap-8 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              <button
                key="add-partner"
                type="button"
                onClick={() =>
                  eventId
                    ? setCreatePartnerOpen(true)
                    : (window.location.href = '/dash/partners/create')
                }
                className="relative flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-background p-7 text-center transition-colors hover:bg-accent/50"
              >
                <div className="flex size-28 items-center justify-center rounded-full border border-border bg-muted">
                  <Plus className="size-10 text-muted-foreground" />
                </div>
                <div className="mt-6">
                  <p className="text-xl font-medium text-primary">
                    Add new {selectedCategory || 'partner'}
                  </p>
                </div>
              </button>
              {isCreatingPartner && (
                <div className="relative rounded-2xl border border-border bg-background p-7 text-center animate-pulse">
                  <div className="mx-auto size-28 rounded-full bg-muted" />
                  <div className="mt-6 flex flex-col items-center gap-2">
                    <div className="h-5 w-32 rounded-md bg-muted" />
                    <div className="h-4 w-24 rounded-md bg-muted" />
                  </div>
                </div>
              )}
              {filteredMembers.map((member, idx) => (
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
                  {member.detailItem ? (
                    <button
                      type="button"
                      onClick={() => setSelectedDetail(member.detailItem!)}
                      className="mx-auto block cursor-pointer p-0"
                    >
                      <img
                        src={member.image}
                        alt={member.name}
                        className="mx-auto aspect-square size-28 rounded-full border border-border object-cover"
                      />
                    </button>
                  ) : (
                    <img
                      src={member.image}
                      alt={member.name}
                      className="mx-auto aspect-square size-28 rounded-full border border-border object-cover"
                    />
                  )}
                  <div className="mt-6 flex flex-col justify-center">
                    {member.detailItem ? (
                      <button
                        type="button"
                        onClick={() => setSelectedDetail(member.detailItem!)}
                        className="text-xl font-medium text-primary hover:underline cursor-pointer p-0"
                      >
                        {member.name}
                      </button>
                    ) : (
                      <p className="text-xl font-medium text-primary">{member.name}</p>
                    )}
                    <p className="text-sm text-muted-foreground">{member.role}</p>
                  </div>
                  {member.tierName && (
                    <>
                      <Separator className="my-6 bg-linear-to-r from-background via-border to-background" />
                      <p className="text-sm text-muted-foreground">{member.tierName} tier</p>
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
        <QuickViewDrawer item={selectedDetail} onClose={() => setSelectedDetail(null)} />
        <CreatePartnerTypeDrawer
          eventId={eventId ? Number(eventId) : undefined}
          open={createTypeOpen}
          onOpenChange={setCreateTypeOpen}
          onCreated={(item) => {
            setExtraCategories((prev) => [...prev, { name: item.name, id: item.id }])
            setSelectedCategory(item.name)
            router.refresh()
          }}
        />
        <GenerateWithPrevemaDrawer
          open={createDesignOpen}
          onOpenChange={setCreateDesignOpen}
          partnerIds={designPartnerIds}
          organizationId={organizationId ?? null}
          partnerTypeIds={designPartnerTypeIds}
          availablePartners={availablePartners}
        />
        {organizationId && (
          <BulkEmailDrawer
            open={sendEmailOpen}
            onOpenChange={setSendEmailOpen}
            participantIds={designPartnerIds}
            organizationId={organizationId}
            entityType="partner"
          />
        )}
        {eventId && selectedPartnerTypeId != null && (
          <CreatePartnerDrawer
            open={createPartnerOpen}
            onOpenChange={setCreatePartnerOpen}
            eventId={Number(eventId)}
            partnerTypeId={selectedPartnerTypeId}
            partnerTypeName={selectedCategory}
            onSubmitting={setIsCreatingPartner}
            onCreated={async () => {
              await router.refresh()
              setIsCreatingPartner(false)
            }}
          />
        )}
      </section>
    </>
  )
}

export { Partners9 }
