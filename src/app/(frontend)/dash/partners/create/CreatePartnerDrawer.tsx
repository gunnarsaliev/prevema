'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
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
import { Textarea } from '@/components/ui/textarea'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Loader2 } from 'lucide-react'
import { partnerSchema, type PartnerFormValues } from '@/lib/schemas/partner'
import { createPartnerInDrawer } from './actions'
import { uploadEventImage } from '../../events/create/actions'

interface TierOption { id: number; name: string }

interface CreatePartnerDrawerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  eventId: number
  partnerTypeId: number
  partnerTypeName: string
  onCreated: () => void
  onSubmitting?: (submitting: boolean) => void
}

function sanitize(data: PartnerFormValues): PartnerFormValues {
  return {
    ...data,
    email: data.email === '' ? null : data.email,
    fieldOfExpertise: data.fieldOfExpertise === '' ? null : data.fieldOfExpertise,
    companyWebsiteUrl: data.companyWebsiteUrl === '' ? null : data.companyWebsiteUrl,
    companyLogoUrl: data.companyLogoUrl === '' ? null : data.companyLogoUrl,
    companyDescription: data.companyDescription === '' ? null : data.companyDescription,
    sponsorshipLevel: data.sponsorshipLevel === '' ? null : data.sponsorshipLevel,
    additionalNotes: data.additionalNotes === '' ? null : data.additionalNotes,
  }
}

export function CreatePartnerDrawer({
  open,
  onOpenChange,
  eventId,
  partnerTypeId,
  partnerTypeName,
  onCreated,
  onSubmitting,
}: CreatePartnerDrawerProps) {
  const [tiers, setTiers] = useState<TierOption[]>([])
  const [logoFile, setLogoFile] = useState<File | null>(null)
  const [logoPreview, setLogoPreview] = useState<string | null>(null)
  const [logoError, setLogoError] = useState<string | null>(null)
  const [serverMessage, setServerMessage] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const {
    register,
    handleSubmit,
    control,
    reset,
    setError,
    formState: { errors },
  } = useForm<PartnerFormValues>({
    resolver: zodResolver(partnerSchema),
    defaultValues: {
      companyName: '',
      event: eventId,
      partnerType: partnerTypeId,
      contactPerson: '',
      contactEmail: '',
      email: null,
      fieldOfExpertise: null,
      companyWebsiteUrl: null,
      companyLogo: null,
      companyLogoUrl: null,
      companyBanner: null,
      companyDescription: null,
      tier: null,
      sponsorshipLevel: null,
      status: 'default',
      additionalNotes: null,
    },
  })

  useEffect(() => {
    if (!open) return
    fetch(`/api/custom/partner-tiers`, { credentials: 'include' })
      .then((r) => r.json())
      .then((d) => Array.isArray(d.tiers) ? setTiers(d.tiers) : null)
      .catch(() => {})
  }, [open])

  // Reset form when partnerTypeId/eventId change (e.g. drawer reopened for different type)
  useEffect(() => {
    reset({
      companyName: '',
      event: eventId,
      partnerType: partnerTypeId,
      contactPerson: '',
      contactEmail: '',
      email: null,
      fieldOfExpertise: null,
      companyWebsiteUrl: null,
      companyLogo: null,
      companyLogoUrl: null,
      companyBanner: null,
      companyDescription: null,
      tier: null,
      sponsorshipLevel: null,
      status: 'default',
      additionalNotes: null,
    })
  }, [eventId, partnerTypeId, reset])

  const handleClose = () => {
    if (isPending) return
    reset()
    setLogoFile(null)
    setLogoPreview(null)
    setLogoError(null)
    setServerMessage(null)
    onOpenChange(false)
  }

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setLogoError(null)
    setLogoFile(file)
    setLogoPreview(URL.createObjectURL(file))
    e.target.value = ''
  }

  const onSubmit = (data: PartnerFormValues) => {
    setServerMessage(null)
    setLogoError(null)
    const sanitized = sanitize(data)

    onSubmitting?.(true)
    startTransition(async () => {
      let imageId: number | undefined

      if (logoFile) {
        const fd = new FormData()
        fd.set('image', logoFile)
        const uploadResult = await uploadEventImage(fd)
        if (!uploadResult.success) {
          setLogoError(uploadResult.message)
          return
        }
        imageId = uploadResult.imageId ?? undefined
      }

      const result = await createPartnerInDrawer(sanitized, imageId)
      if (!result.success) {
        if ('errors' in result && result.errors) {
          Object.entries(result.errors).forEach(([field, messages]) => {
            setError(field as keyof PartnerFormValues, { type: 'server', message: messages?.[0] })
          })
        }
        setServerMessage(result.message ?? 'Something went wrong. Please try again.')
        onSubmitting?.(false)
        return
      }

      reset()
      setLogoFile(null)
      setLogoPreview(null)
      onCreated()
      onOpenChange(false)
    })
  }

  return (
    <Sheet open={open} onOpenChange={(v) => { if (!v) handleClose() }}>
      <SheetContent side="right" className="flex flex-col sm:max-w-lg p-0">
        <SheetHeader className="px-6 pt-6 pb-4 border-b">
          <SheetTitle>New {partnerTypeName}</SheetTitle>
        </SheetHeader>

        <ScrollArea className="flex-1">
          <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-6 px-6 py-6">
            {serverMessage && (
              <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
                {serverMessage}
              </div>
            )}

            {/* Hidden fields */}
            <input type="hidden" {...register('event', { valueAsNumber: true })} />
            <input type="hidden" {...register('partnerType', { valueAsNumber: true })} />

            {/* Company name */}
            <div className="space-y-1.5">
              <Label htmlFor="cp-companyName">Company name *</Label>
              <Input
                id="cp-companyName"
                {...register('companyName')}
                placeholder="Acme Corp"
                className={errors.companyName ? 'border-destructive' : ''}
                autoFocus
              />
              {errors.companyName && (
                <p className="text-xs text-destructive">{errors.companyName.message}</p>
              )}
            </div>

            {/* Contact person */}
            <div className="space-y-1.5">
              <Label htmlFor="cp-contactPerson">Contact person *</Label>
              <Input
                id="cp-contactPerson"
                {...register('contactPerson')}
                placeholder="Jane Smith"
                className={errors.contactPerson ? 'border-destructive' : ''}
              />
              {errors.contactPerson && (
                <p className="text-xs text-destructive">{errors.contactPerson.message}</p>
              )}
            </div>

            {/* Contact email */}
            <div className="space-y-1.5">
              <Label htmlFor="cp-contactEmail">Contact email *</Label>
              <Input
                id="cp-contactEmail"
                type="email"
                {...register('contactEmail')}
                placeholder="jane@example.com"
                className={errors.contactEmail ? 'border-destructive' : ''}
              />
              {errors.contactEmail && (
                <p className="text-xs text-destructive">{errors.contactEmail.message}</p>
              )}
            </div>

            {/* Status */}
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Controller
                name="status"
                control={control}
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="default">Default</SelectItem>
                      <SelectItem value="contacted">Contacted</SelectItem>
                      <SelectItem value="confirmed">Confirmed</SelectItem>
                      <SelectItem value="declined">Declined</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            {/* Tier */}
            {tiers.length > 0 && (
              <div className="space-y-1.5">
                <Label>Tier</Label>
                <Controller
                  name="tier"
                  control={control}
                  render={({ field }) => (
                    <Select
                      value={field.value ? String(field.value) : ''}
                      onValueChange={(v) => field.onChange(v ? Number(v) : null)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="No tier" />
                      </SelectTrigger>
                      <SelectContent>
                        {tiers.map((t) => (
                          <SelectItem key={t.id} value={String(t.id)}>{t.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
            )}

            {/* Company logo */}
            <div className="space-y-1.5">
              <Label>Company logo</Label>
              {logoPreview ? (
                <div className="flex items-center gap-3">
                  <img src={logoPreview} alt="Logo" className="size-16 rounded-lg object-contain border" />
                  <div className="flex flex-col gap-1.5">
                    <Button type="button" variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
                      Change
                    </Button>
                    <Button type="button" variant="ghost" size="sm" onClick={() => { setLogoFile(null); setLogoPreview(null) }}>
                      Remove
                    </Button>
                  </div>
                </div>
              ) : (
                <Button type="button" variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
                  Upload logo
                </Button>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={handleLogoChange}
              />
              {logoError && <p className="text-xs text-destructive">{logoError}</p>}
            </div>

            {/* Optional fields */}
            <div className="space-y-1.5">
              <Label htmlFor="cp-website">Website</Label>
              <Input
                id="cp-website"
                {...register('companyWebsiteUrl')}
                placeholder="https://example.com"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cp-description">Company description</Label>
              <Textarea
                id="cp-description"
                {...register('companyDescription')}
                placeholder="Brief description…"
                rows={3}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cp-notes">Additional notes</Label>
              <Textarea
                id="cp-notes"
                {...register('additionalNotes')}
                placeholder="Internal notes…"
                rows={2}
              />
            </div>

            <div className="flex justify-end gap-3 pt-2 pb-2">
              <Button type="button" variant="outline" onClick={handleClose} disabled={isPending}>
                Cancel
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending && <Loader2 className="mr-2 size-4 animate-spin" />}
                {isPending ? 'Creating…' : `Create ${partnerTypeName}`}
              </Button>
            </div>
          </form>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  )
}
