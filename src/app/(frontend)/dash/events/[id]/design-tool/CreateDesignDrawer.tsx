'use client'

import { useState, useEffect } from 'react'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Loader2 } from 'lucide-react'

interface CreateDesignDrawerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  eventId: string
  onCreated: (template: { id: string; name: string; width: number; height: number }) => void
}

const PRESET_SIZES = [
  { id: 'social-media-square', label: '1:1 Social media image', width: 540, height: 540 },
  { id: 'story-16-9', label: '16:9 - Story image', width: 960, height: 540 },
  {
    id: 'social-publication-9-16',
    label: '9:16 - Social media publication',
    width: 540,
    height: 960,
  },
  { id: 'custom', label: 'Custom size', width: 0, height: 0 },
]

export default function CreateDesignDrawer({
  open,
  onOpenChange,
  eventId,
  onCreated,
}: CreateDesignDrawerProps) {
  const [name, setName] = useState('')
  const [sizeId, setSizeId] = useState('social-media-square')
  const [customWidth, setCustomWidth] = useState('540')
  const [customHeight, setCustomHeight] = useState('540')
  const [participantRoleId, setParticipantRoleId] = useState<string>('')
  const [partnerTypeId, setPartnerTypeId] = useState<string>('')
  const [roles, setRoles] = useState<Array<{ id: string | number; name: string }>>([])
  const [partnerTypes, setPartnerTypes] = useState<Array<{ id: string | number; name: string }>>([])
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    fetch(`/api/custom/participant-roles?event=${eventId}`, { credentials: 'include' })
      .then((r) => r.json())
      .then((data) => {
        if (data.success) setRoles(data.roles)
      })
      .catch(() => {})

    fetch(`/api/custom/partner-types?event=${eventId}`, { credentials: 'include' })
      .then((r) => r.json())
      .then((data) => {
        if (data.success) setPartnerTypes(data.partnerTypes)
      })
      .catch(() => {})
  }, [open, eventId])

  const resolvedSize = () => {
    if (sizeId === 'custom') {
      return { width: parseInt(customWidth, 10) || 540, height: parseInt(customHeight, 10) || 540 }
    }
    const preset = PRESET_SIZES.find((p) => p.id === sizeId)
    return { width: preset?.width ?? 540, height: preset?.height ?? 540 }
  }

  const handleSubmit = async () => {
    if (!name.trim()) {
      setError('Design name is required')
      return
    }
    setError(null)
    setIsSubmitting(true)

    const { width, height } = resolvedSize()

    const body: Record<string, unknown> = {
      name: name.trim(),
      width,
      height,
      event: eventId,
      elements: [],
      backgroundColor: '#ffffff',
    }
    if (participantRoleId) body.participantRole = [participantRoleId]
    if (partnerTypeId) body.partnerType = [partnerTypeId]

    try {
      const res = await fetch('/api/custom/image-templates', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        setError(data.error || 'Failed to create design')
        return
      }
      onCreated({ id: String(data.template.id), name: data.template.name, width, height })
      setName('')
      setSizeId('social-media-square')
      setParticipantRoleId('')
      setPartnerTypeId('')
    } catch {
      setError('Network error — please try again')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-[400px] sm:w-[480px]">
        <SheetHeader>
          <SheetTitle>New Design</SheetTitle>
          <SheetDescription>Create a new design for this event</SheetDescription>
        </SheetHeader>

        <div className="space-y-5 mt-6">
          <div className="space-y-2">
            <Label htmlFor="design-name">Design Name *</Label>
            <Input
              id="design-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Speaker Badge"
            />
          </div>

          <div className="space-y-2">
            <Label>Template Size</Label>
            <Select value={sizeId} onValueChange={setSizeId}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PRESET_SIZES.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.label}
                    {s.width > 0 && ` (${s.width}×${s.height})`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {sizeId === 'custom' && (
              <div className="flex items-center gap-2 mt-2">
                <Input
                  type="number"
                  value={customWidth}
                  onChange={(e) => setCustomWidth(e.target.value)}
                  placeholder="Width"
                  min={100}
                  max={2000}
                />
                <span className="text-muted-foreground">×</span>
                <Input
                  type="number"
                  value={customHeight}
                  onChange={(e) => setCustomHeight(e.target.value)}
                  placeholder="Height"
                  min={100}
                  max={2000}
                />
              </div>
            )}
          </div>

          {roles.length > 0 && (
            <div className="space-y-2">
              <Label>Participant Role (optional)</Label>
              <Select value={participantRoleId || 'none'} onValueChange={(v) => setParticipantRoleId(v === 'none' ? '' : v)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a role..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  {roles.map((r) => (
                    <SelectItem key={String(r.id)} value={String(r.id)}>
                      {r.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {partnerTypes.length > 0 && (
            <div className="space-y-2">
              <Label>Partner Type (optional)</Label>
              <Select value={partnerTypeId || 'none'} onValueChange={(v) => setPartnerTypeId(v === 'none' ? '' : v)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a type..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  {partnerTypes.map((pt) => (
                    <SelectItem key={String(pt.id)} value={String(pt.id)}>
                      {pt.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {error && <p className="text-sm text-destructive">{error}</p>}

          <Button className="w-full" onClick={handleSubmit} disabled={isSubmitting}>
            {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
            Create Design
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  )
}
