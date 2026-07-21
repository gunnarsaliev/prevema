'use client'

import type { Partner, Media } from '@/payload-types'
import type { QuickViewItem } from '../components/QuickViewDrawer'
import {
  UserIcon,
  EnvelopeIcon,
  BuildingOffice2Icon,
  GlobeAltIcon,
  CalendarIcon,
} from '@heroicons/react/16/solid'

const STATUS_COLOR: Record<string, 'zinc' | 'blue' | 'green' | 'red'> = {
  default: 'zinc',
  contacted: 'blue',
  confirmed: 'green',
  declined: 'red',
}

const STATUS_LABEL: Record<string, string> = {
  default: 'Default',
  contacted: 'Contacted',
  confirmed: 'Confirmed',
  declined: 'Declined',
}

function relationName(rel: unknown): string {
  if (!rel) return '—'
  if (typeof rel === 'object' && rel !== null && 'name' in rel) {
    return (rel as { name: string }).name ?? '—'
  }
  return '—'
}

function mediaUrl(value: unknown): string | null {
  if (!value) return null
  if (typeof value === 'object' && value !== null && 'url' in value) {
    return (value as Media).url ?? null
  }
  return null
}

export function partnerToItem(p: Partner): QuickViewItem {
  const logoUrl = mediaUrl(p.companyLogo) ?? p.companyLogoUrl ?? null
  const typeName = relationName(p.partnerType)
  const tierName = relationName(p.tier)
  const eventName = relationName(p.event)

  const badges: NonNullable<QuickViewItem['badges']> = []
  if (p.status)
    badges.push({
      label: STATUS_LABEL[p.status] ?? p.status,
      color: STATUS_COLOR[p.status] ?? 'zinc',
    })
  if (typeName !== '—') badges.push({ label: typeName, color: 'zinc' })
  if (tierName !== '—') badges.push({ label: tierName, color: 'zinc' })

  const fields: QuickViewItem['fields'] = []
  if (p.contactPerson)
    fields.push({
      icon: <UserIcon className="size-4 fill-zinc-400 dark:fill-zinc-500" />,
      text: p.contactPerson,
    })
  if (p.contactEmail)
    fields.push({
      icon: <EnvelopeIcon className="size-4 fill-zinc-400 dark:fill-zinc-500" />,
      text: p.contactEmail,
    })
  if (p.fieldOfExpertise)
    fields.push({
      icon: <BuildingOffice2Icon className="size-4 fill-zinc-400 dark:fill-zinc-500" />,
      text: p.fieldOfExpertise,
    })
  if (p.companyWebsiteUrl)
    fields.push({
      icon: <GlobeAltIcon className="size-4 fill-zinc-400 dark:fill-zinc-500" />,
      text: p.companyWebsiteUrl,
    })
  if (eventName !== '—')
    fields.push({
      icon: <CalendarIcon className="size-4 fill-zinc-400 dark:fill-zinc-500" />,
      text: eventName,
    })

  const sections: QuickViewItem['sections'] = []
  if (p.companyDescription) sections.push({ title: 'About', content: p.companyDescription })

  return {
    id: p.id,
    title: p.companyName,
    imageUrl: logoUrl,
    badges,
    fields,
    sections,
    detailHref: `/dash/partners/${p.id}`,
  }
}
