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
import { participantSchema, type ParticipantFormValues } from '@/lib/schemas/participant'
import { createParticipantInDrawer, uploadParticipantImage } from './actions'
import { COUNTRY_OPTIONS } from '@/lib/countries'

interface CreateParticipantDrawerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  eventId: number
  participantRoleId: number
  participantRoleName: string
  onCreated: () => void
  onSubmitting?: (submitting: boolean) => void
}

function sanitize(data: ParticipantFormValues): ParticipantFormValues {
  return {
    ...data,
    biography: data.biography === '' ? null : data.biography,
    country: data.country === '' ? null : data.country,
    phoneNumber: data.phoneNumber === '' ? null : data.phoneNumber,
    companyName: data.companyName === '' ? null : data.companyName,
    companyPosition: data.companyPosition === '' ? null : data.companyPosition,
    companyWebsite: data.companyWebsite === '' ? null : data.companyWebsite,
    internalNotes: data.internalNotes === '' ? null : data.internalNotes,
    presentationTopic: data.presentationTopic === '' ? null : data.presentationTopic,
    presentationSummary: data.presentationSummary === '' ? null : data.presentationSummary,
    technicalRequirements: data.technicalRequirements === '' ? null : data.technicalRequirements,
  }
}

const defaultValues = (eventId: number, roleId: number): ParticipantFormValues => ({
  name: '',
  email: '',
  event: eventId,
  participantRole: roleId,
  status: 'not-approved',
  imageUrl: null,
  biography: null,
  country: null,
  phoneNumber: null,
  companyLogoUrl: null,
  companyName: null,
  companyPosition: null,
  companyWebsite: null,
  internalNotes: null,
  presentationTopic: null,
  presentationSummary: null,
  technicalRequirements: null,
})

export function CreateParticipantDrawer({
  open,
  onOpenChange,
  eventId,
  participantRoleId,
  participantRoleName,
  onCreated,
  onSubmitting,
}: CreateParticipantDrawerProps) {
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [imageError, setImageError] = useState<string | null>(null)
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
  } = useForm<ParticipantFormValues>({
    resolver: zodResolver(participantSchema),
    defaultValues: defaultValues(eventId, participantRoleId),
  })

  useEffect(() => {
    reset(defaultValues(eventId, participantRoleId))
  }, [eventId, participantRoleId, reset])

  const handleClose = () => {
    if (isPending) return
    reset(defaultValues(eventId, participantRoleId))
    setImageFile(null)
    setImagePreview(null)
    setImageError(null)
    setServerMessage(null)
    onOpenChange(false)
  }

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setImageError(null)
    setImageFile(file)
    setImagePreview(URL.createObjectURL(file))
    e.target.value = ''
  }

  const onSubmit = (data: ParticipantFormValues) => {
    setServerMessage(null)
    setImageError(null)
    const sanitized = sanitize(data)

    onSubmitting?.(true)
    startTransition(async () => {
      let imageId: number | undefined

      if (imageFile) {
        const fd = new FormData()
        fd.set('image', imageFile)
        const uploadResult = await uploadParticipantImage(fd)
        if (!uploadResult.success) {
          setImageError(uploadResult.message)
          onSubmitting?.(false)
          return
        }
        imageId = uploadResult.imageId
      }

      const result = await createParticipantInDrawer(sanitized, imageId)
      if (!result.success) {
        if ('errors' in result && result.errors) {
          Object.entries(result.errors).forEach(([field, messages]) => {
            setError(field as keyof ParticipantFormValues, { type: 'server', message: messages?.[0] })
          })
        }
        setServerMessage(result.message ?? 'Something went wrong. Please try again.')
        onSubmitting?.(false)
        return
      }

      reset(defaultValues(eventId, participantRoleId))
      setImageFile(null)
      setImagePreview(null)
      onCreated()
      onOpenChange(false)
    })
  }

  return (
    <Sheet open={open} onOpenChange={(v) => { if (!v) handleClose() }}>
      <SheetContent side="right" className="flex flex-col gap-0 sm:max-w-lg p-0" showCloseButton={false}>
        <SheetHeader className="flex-row items-center justify-between gap-4 space-y-0 border-b px-6 py-4">
          <SheetTitle>New {participantRoleName}</SheetTitle>
          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={handleClose} disabled={isPending}>
              Cancel
            </Button>
            <Button type="submit" form="create-participant-form" size="sm" disabled={isPending}>
              {isPending && <Loader2 className="mr-2 size-4 animate-spin" />}
              {isPending ? 'Creating…' : `Create ${participantRoleName}`}
            </Button>
          </div>
        </SheetHeader>

        <ScrollArea className="min-h-0 flex-1">
          <form
            id="create-participant-form"
            onSubmit={handleSubmit(onSubmit)}
            className="flex flex-col gap-6 px-6 py-6"
          >
            {serverMessage && (
              <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
                {serverMessage}
              </div>
            )}

            <input type="hidden" {...register('event', { valueAsNumber: true })} />
            <input type="hidden" {...register('participantRole', { valueAsNumber: true })} />

            {/* Name */}
            <div className="space-y-1.5">
              <Label htmlFor="cp-name">Name *</Label>
              <Input
                id="cp-name"
                {...register('name')}
                placeholder="Jane Smith"
                className={errors.name ? 'border-destructive' : ''}
                autoFocus
              />
              {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
            </div>

            {/* Email */}
            <div className="space-y-1.5">
              <Label htmlFor="cp-email">Email *</Label>
              <Input
                id="cp-email"
                type="email"
                {...register('email')}
                placeholder="jane@example.com"
                className={errors.email ? 'border-destructive' : ''}
              />
              {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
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
                      <SelectItem value="not-approved">Not Approved</SelectItem>
                      <SelectItem value="approved">Approved</SelectItem>
                      <SelectItem value="need-info">Need Info</SelectItem>
                      <SelectItem value="cancelled">Cancelled</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            {/* Country */}
            <div className="space-y-1.5">
              <Label>Country</Label>
              <Controller
                name="country"
                control={control}
                render={({ field }) => (
                  <Select value={field.value ?? ''} onValueChange={(v) => field.onChange(v || null)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select country" />
                    </SelectTrigger>
                    <SelectContent>
                      {COUNTRY_OPTIONS.map((c) => (
                        <SelectItem key={c.isoCode} value={c.name}>{c.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            {/* Phone */}
            <div className="space-y-1.5">
              <Label htmlFor="cp-phone">Phone</Label>
              <Input id="cp-phone" {...register('phoneNumber')} placeholder="+1 555 000 0000" />
            </div>

            {/* Profile photo */}
            <div className="space-y-1.5">
              <Label>Profile photo</Label>
              {imagePreview ? (
                <div className="flex items-center gap-3">
                  <img src={imagePreview} alt="Preview" className="size-16 rounded-full object-cover border" />
                  <div className="flex flex-col gap-1.5">
                    <Button type="button" variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
                      Change
                    </Button>
                    <Button type="button" variant="ghost" size="sm" onClick={() => { setImageFile(null); setImagePreview(null) }}>
                      Remove
                    </Button>
                  </div>
                </div>
              ) : (
                <Button type="button" variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
                  Upload photo
                </Button>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={handleImageChange}
              />
              {imageError && <p className="text-xs text-destructive">{imageError}</p>}
            </div>

            {/* Company */}
            <div className="space-y-1.5">
              <Label htmlFor="cp-company">Company</Label>
              <Input id="cp-company" {...register('companyName')} placeholder="Acme Corp" />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cp-position">Position</Label>
              <Input id="cp-position" {...register('companyPosition')} placeholder="CEO" />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cp-website">Website</Label>
              <Input id="cp-website" {...register('companyWebsite')} placeholder="https://example.com" />
            </div>

            {/* Bio */}
            <div className="space-y-1.5">
              <Label htmlFor="cp-bio">Biography</Label>
              <Textarea id="cp-bio" {...register('biography')} placeholder="Brief bio…" rows={3} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cp-notes">Internal notes</Label>
              <Textarea id="cp-notes" {...register('internalNotes')} placeholder="Internal notes…" rows={2} />
            </div>
          </form>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  )
}
