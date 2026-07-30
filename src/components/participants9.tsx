'use client'

import Link from 'next/link'
import { Check, Copy, ExternalLink, MoreHorizontal, Plus, SearchIcon, Share2 } from 'lucide-react'
import { useMemo, useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { PageHeader } from '@/components/layout/page-header'

import { QuickViewDrawer } from '@/app/(frontend)/dash/components/QuickViewDrawer'
import type { QuickViewItem } from '@/app/(frontend)/dash/components/QuickViewDrawer'
import { GenerateWithPrevemaDrawer } from '@/app/(frontend)/dash/participants/GenerateWithPrevemaDrawer'
import type { AvailableParticipant } from '@/app/(frontend)/dash/participants/GenerateWithPrevemaDrawer'
import { BulkEmailDrawer } from '@/components/BulkEmailDrawer'
import { CreateParticipantRoleDrawer } from '@/app/(frontend)/dash/participants/create/CreateParticipantRoleDrawer'
import { CreateParticipantDrawer } from '@/app/(frontend)/dash/participants/create/CreateParticipantDrawer'
import { ScrollableTabsList } from '@/components/shadcnblocks/scrollable-tabslist'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Separator } from '@/components/ui/separator'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { cn } from '@/lib/utils'

interface ParticipantMember {
  name: string
  image: string
  role: string
  detailHref?: string
  detailItem?: QuickViewItem
  categories: string
  roleId?: number | null
}

interface Participants9Props {
  categories?: string[]
  members?: ParticipantMember[]
  className?: string
  organizationId?: string | null
  eventId?: string
}

const Participants9 = ({
  categories = [],
  members = [],
  className,
  organizationId,
  eventId,
}: Participants9Props) => {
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
  const [copied, setCopied] = useState(false)

  const handleTabChange = (value: string) => {
    if (value === CREATE_TAB) {
      setCreateRoleOpen(true)
      return
    }
    setSelectedCategory(value)
  }
  const [searchQuery, setSearchQuery] = useState('')
  const [isSearchOpen, setIsSearchOpen] = useState(false)
  const [selectedDetail, setSelectedDetail] = useState<QuickViewItem | null>(null)
  const [createDesignOpen, setCreateDesignOpen] = useState(false)
  const [sendEmailOpen, setSendEmailOpen] = useState(false)
  const [createParticipantOpen, setCreateParticipantOpen] = useState(false)
  const [isCreatingParticipant, setIsCreatingParticipant] = useState(false)

  const selectedRoleId =
    members.find((m) => m.categories === selectedCategory)?.roleId ??
    extraCategories.find((c) => c.name === selectedCategory)?.id ??
    null

  const designParticipantIds = useMemo(
    () =>
      members
        .filter((m) => m.categories === selectedCategory && m.detailItem?.id != null)
        .map((m) => String(m.detailItem!.id)),
    [members, selectedCategory],
  )
  const designRoleIds = useMemo(
    () => (selectedRoleId != null ? [selectedRoleId] : []),
    [selectedRoleId],
  )
  const availableParticipants = useMemo(
    () =>
      members
        .filter((m) => m.detailItem?.id != null && m.roleId != null)
        .map<AvailableParticipant>((m) => ({
          id: m.detailItem!.id as number,
          name: m.name,
          roleId: m.roleId!,
          roleName: m.categories,
        })),
    [members],
  )

  useEffect(() => {
    if (isSearchOpen) {
      const input = document.getElementById('participants9-search') as HTMLInputElement | null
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
        title="Participants"
        description="Manage participants registered for this event."
        tooltip="Participants registered for this event"
        button={
          <div className="flex items-center gap-3">
            {selectedRoleId != null && (
              <div className="flex items-center gap-3 text-sm">
                <a
                  href={
                    eventId
                      ? `/participant-register/${selectedRoleId}/${eventId}`
                      : `/participant-register/${selectedRoleId}`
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
                      ? `${window.location.origin}/participant-register/${selectedRoleId}/${eventId}`
                      : `${window.location.origin}/participant-register/${selectedRoleId}`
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
                    const url = eventId
                      ? `${window.location.origin}/participant-register/${selectedRoleId}/${eventId}`
                      : `${window.location.origin}/participant-register/${selectedRoleId}`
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
              <Link href={`/dash/events/${eventId}/participant-roles`}>Participant types</Link>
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
                    id="participants9-search"
                    placeholder="Search participants"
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
                {filteredMembers.length} {selectedCategory || 'participants'}
              </span>
            </div>
            <div className="mt-9 grid gap-8 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              <button
                key="add-participant"
                type="button"
                onClick={() =>
                  eventId
                    ? setCreateParticipantOpen(true)
                    : (window.location.href = '/dash/participants/create')
                }
                className="relative flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-background p-7 text-center transition-colors hover:bg-accent/50"
              >
                <div className="flex size-28 items-center justify-center rounded-full border border-border bg-muted">
                  <Plus className="size-10 text-muted-foreground" />
                </div>
                <div className="mt-6">
                  <p className="text-xl font-medium text-primary">
                    Add new {selectedCategory || 'participant'}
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
                </div>
              ))}
            </div>
          </div>
        </div>
        <QuickViewDrawer item={selectedDetail} onClose={() => setSelectedDetail(null)} />
        <CreateParticipantRoleDrawer
          eventId={eventId ? Number(eventId) : undefined}
          open={createRoleOpen}
          onOpenChange={setCreateRoleOpen}
          onCreated={(item) => {
            setExtraCategories((prev) => [...prev, { name: item.name, id: item.id }])
            setSelectedCategory(item.name)
            router.refresh()
          }}
        />
        <GenerateWithPrevemaDrawer
          open={createDesignOpen}
          onOpenChange={setCreateDesignOpen}
          participantIds={designParticipantIds}
          organizationId={organizationId ?? null}
          participantRoleIds={designRoleIds}
          availableParticipants={availableParticipants}
        />
        {organizationId && (
          <BulkEmailDrawer
            open={sendEmailOpen}
            onOpenChange={setSendEmailOpen}
            participantIds={designParticipantIds}
            organizationId={organizationId}
            entityType="participant"
          />
        )}
        {eventId && selectedRoleId != null && (
          <CreateParticipantDrawer
            open={createParticipantOpen}
            onOpenChange={setCreateParticipantOpen}
            eventId={Number(eventId)}
            participantRoleId={selectedRoleId}
            participantRoleName={selectedCategory}
            onSubmitting={setIsCreatingParticipant}
            onCreated={async () => {
              await router.refresh()
              setIsCreatingParticipant(false)
            }}
          />
        )}
      </section>
    </>
  )
}

export { Participants9 }
