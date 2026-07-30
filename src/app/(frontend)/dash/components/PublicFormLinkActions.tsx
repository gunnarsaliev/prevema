'use client'

import { useState } from 'react'
import { Copy, Check, ExternalLink, Share2 } from 'lucide-react'
import { Button } from '@/components/ui/button'

function normalizeToPath(url: string): string {
  try {
    const parsed = new URL(url)
    return parsed.pathname + parsed.search + parsed.hash
  } catch {
    return url
  }
}

interface PublicFormLinkActionsProps {
  url: string | null | undefined
}

export function PublicFormLinkActions({ url }: PublicFormLinkActionsProps) {
  const [copied, setCopied] = useState(false)
  const linkUrl = url

  if (!linkUrl) return null

  const absolute =
    typeof window !== 'undefined' ? `${window.location.origin}${normalizeToPath(linkUrl)}` : linkUrl

  async function handleCopy() {
    await navigator.clipboard.writeText(absolute)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  function handleOpen() {
    if (!linkUrl) return
    window.open(normalizeToPath(linkUrl), '_blank', 'noopener,noreferrer')
  }

  async function handleShare() {
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Registration form', url: absolute })
      } catch {
        // sharing cancelled or failed
      }
    } else {
      await handleCopy()
    }
  }

  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      <Button variant="outline" size="sm" onClick={handleCopy}>
        {copied ? (
          <Check className="mr-1.5 size-4 text-green-500" />
        ) : (
          <Copy className="mr-1.5 size-4" />
        )}
        {copied ? 'Copied' : 'Copy'}
      </Button>
      <Button variant="outline" size="sm" onClick={handleOpen}>
        <ExternalLink className="mr-1.5 size-4" />
        Open
      </Button>
      <Button variant="outline" size="sm" onClick={handleShare}>
        <Share2 className="mr-1.5 size-4" />
        Share
      </Button>
    </div>
  )
}
