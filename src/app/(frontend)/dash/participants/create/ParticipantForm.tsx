'use client'

import { useForm, Controller, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTransition, useState, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Upload } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/catalyst/button'
import { Divider } from '@/components/catalyst/divider'
import { Field, ErrorMessage, Label } from '@/components/catalyst/fieldset'
import { Heading, Subheading } from '@/components/catalyst/heading'
import { Input } from '@/components/catalyst/input'
import { Select } from '@/components/catalyst/select'
import { Textarea } from '@/components/catalyst/textarea'
import { Text } from '@/components/catalyst/text'
import { participantSchema, type ParticipantFormValues } from '@/lib/schemas/participant'
import {
  createParticipant,
  createParticipantInDrawer,
  updateParticipant,
  uploadParticipantImage,
} from './actions'
import { CreateParticipantRoleDrawer } from './CreateParticipantRoleDrawer'
import { COUNTRY_OPTIONS, getCountryDialingCode, getCountryFlag } from '@/lib/countries'

type RoleOption = { id: number; name: string }
type EventOption = { id: number; name: string }

type ParticipantFormProps =
  | {
      mode: 'create'
      eventId?: number
      eventName?: string
      events?: EventOption[]
      participantRoles: RoleOption[]
      imageUrlPreview?: string | null
      /** When provided, form runs in drawer mode: submits via a non-redirecting
       * action and calls this instead of navigating. */
      onCreated?: (participant: { id: string }) => void
      /** Called when Cancel is clicked in drawer mode (ignored otherwise). */
      onCancel?: () => void
      /** Reports submit-pending state so a drawer wrapper can render its own submit control. */
      onPendingChange?: (pending: boolean) => void
    }
  | {
      mode: 'edit'
      participantId: string
      eventId: number
      eventName: string
      participantRoles: RoleOption[]
      defaultValues: ParticipantFormValues
      imageUrlPreview?: string | null
    }

function getLocalPhoneNumber(
  phoneNumber: string | null | undefined,
  country: string | null | undefined,
) {
  const dialingCode = getCountryDialingCode(country)
  return phoneNumber?.startsWith(dialingCode)
    ? phoneNumber.slice(dialingCode.length).trim()
    : phoneNumber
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

export function ParticipantForm(props: ParticipantFormProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  useEffect(() => {
    if (props.mode === 'create') props.onPendingChange?.(isPending)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPending])
  const [serverMessage, setServerMessage] = useState<string | null>(null)
  const [roles, setRoles] = useState<RoleOption[]>(props.participantRoles)
  const [roleDrawerOpen, setRoleDrawerOpen] = useState(false)
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(props.imageUrlPreview ?? null)
  const [existingImageRemoved, setExistingImageRemoved] = useState(false)
  const [imageError, setImageError] = useState<string | null>(null)
  const [imageLoading, setImageLoading] = useState(Boolean(props.imageUrlPreview))
  const fileInputRef = useRef<HTMLInputElement>(null)

  const defaultValues: ParticipantFormValues =
    props.mode === 'edit'
      ? {
          ...props.defaultValues,
          phoneNumber: getLocalPhoneNumber(
            props.defaultValues.phoneNumber,
            props.defaultValues.country,
          ),
        }
      : {
          name: '',
          email: '',
          event: props.eventId ?? (undefined as any),
          participantRole: roles.length === 1 ? roles[0].id : (undefined as any),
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
        }

  const [phoneCountryCode, setPhoneCountryCode] = useState(() =>
    getCountryDialingCode(defaultValues.country),
  )

  const {
    register,
    handleSubmit,
    control,
    setError,
    setValue,
    formState: { errors },
  } = useForm<ParticipantFormValues>({
    resolver: zodResolver(participantSchema),
    defaultValues,
  })

  const selectedEventId = useWatch({ control, name: 'event' })

  useEffect(() => {
    setImageLoading(Boolean(imagePreview))
  }, [imagePreview])

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setImageError(null)
    setImageFile(file)
    setImagePreview(URL.createObjectURL(file))
    setExistingImageRemoved(false)
    e.target.value = ''
  }

  const removeImage = () => {
    setImageFile(null)
    setImagePreview(null)
    setExistingImageRemoved(true)
    setImageError(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const onSubmit = (data: ParticipantFormValues) => {
    setServerMessage(null)
    setImageError(null)
    const localPhoneNumber = data.phoneNumber?.startsWith(phoneCountryCode)
      ? data.phoneNumber.slice(phoneCountryCode.length).trim()
      : data.phoneNumber
    const sanitized = sanitize({
      ...data,
      phoneNumber: localPhoneNumber
        ? `${phoneCountryCode} ${localPhoneNumber}`.trim()
        : localPhoneNumber,
    })

    startTransition(async () => {
      let imageId: number | null | undefined = undefined

      if (imageFile) {
        const fd = new FormData()
        fd.set('image', imageFile)
        const uploadResult = await uploadParticipantImage(fd)
        if (!uploadResult.success) {
          setImageError(uploadResult.message)
          return
        }
        imageId = uploadResult.imageId
      } else if (props.mode === 'edit' && existingImageRemoved) {
        imageId = null
      }

      if (props.mode === 'create') {
        if (props.onCreated) {
          const result = await createParticipantInDrawer(sanitized, imageId ?? undefined)
          if (!result.success) {
            if (result.errors) {
              Object.entries(result.errors).forEach(([field, messages]) => {
                setError(field as keyof ParticipantFormValues, {
                  type: 'server',
                  message: messages?.[0],
                })
              })
            }
            setServerMessage(result.message ?? 'Something went wrong. Please try again.')
            return
          }
          props.onCreated({ id: result.participantId })
          return
        }

        const result = await createParticipant(sanitized, imageId ?? undefined)
        if (!result.success) {
          if (result.errors) {
            Object.entries(result.errors).forEach(([field, messages]) => {
              setError(field as keyof ParticipantFormValues, {
                type: 'server',
                message: messages?.[0],
              })
            })
          }
          setServerMessage(result.message ?? 'Something went wrong. Please try again.')
        }
      } else {
        const result = await updateParticipant(props.participantId, sanitized, imageId)
        if (!result.success) {
          if (result.errors) {
            Object.entries(result.errors).forEach(([field, messages]) => {
              setError(field as keyof ParticipantFormValues, {
                type: 'server',
                message: messages?.[0],
              })
            })
          }
          setServerMessage(result.message ?? 'Something went wrong. Please try again.')
        }
      }
    })
  }

  const isDrawerMode = props.mode === 'create' && !!props.onCreated
  const cancelHref =
    props.mode === 'edit' ? `/dash/participants/${props.participantId}` : '/dash/participants'
  const handleCancel = () => {
    if (props.mode === 'create' && isDrawerMode) {
      props.onCancel?.()
      return
    }
    router.push(cancelHref)
  }
  const sectionClassName = isDrawerMode ? 'space-y-6' : 'grid gap-x-8 gap-y-6 sm:grid-cols-2'

  return (
    <>
      <form
        id="participant-form"
        onSubmit={handleSubmit(onSubmit)}
        className={isDrawerMode ? undefined : 'mx-auto max-w-4xl'}
      >
        {!isDrawerMode && (
          <>
            <Heading>{props.mode === 'edit' ? 'Edit Participant' : 'New Participant'}</Heading>
            <Divider className="my-10 mt-6" />
          </>
        )}

        {serverMessage && (
          <div className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-800 dark:bg-red-950 dark:text-red-200">
            {serverMessage}
          </div>
        )}

        {/* Event */}
        <section className={sectionClassName}>
          <div className="space-y-1">
            <Subheading>Event</Subheading>
            <Text>The event this participant is associated with.</Text>
          </div>
          <div>
            {props.mode === 'create' && !props.eventId ? (
              <Field>
                <Label>Event *</Label>
                <Controller
                  name="event"
                  control={control}
                  render={({ field }) => (
                    <Select
                      {...field}
                      value={field.value ?? ''}
                      onChange={(e) =>
                        field.onChange(e.target.value ? Number(e.target.value) : undefined)
                      }
                      data-invalid={errors.event ? true : undefined}
                    >
                      <option value="">Select event</option>
                      {(props.events ?? []).map((e) => (
                        <option key={e.id} value={e.id}>
                          {e.name}
                        </option>
                      ))}
                    </Select>
                  )}
                />
                {errors.event && <ErrorMessage>{errors.event.message}</ErrorMessage>}
              </Field>
            ) : (
              <>
                <input type="hidden" {...register('event', { valueAsNumber: true })} />
                <p className="py-2 text-sm/6 text-zinc-950 dark:text-white">{props.eventName}</p>
              </>
            )}
          </div>
        </section>

        <Divider className="my-10" soft />

        {/* Basics */}
        <section className={sectionClassName}>
          <div className="space-y-1">
            <Subheading>Basics</Subheading>
            <Text>Core identity and role information.</Text>
          </div>
          <div className="space-y-6">
            <Field>
              <Label>Name *</Label>
              <Input
                {...register('name')}
                placeholder="Jane Smith"
                data-invalid={errors.name ? true : undefined}
              />
              {errors.name && <ErrorMessage>{errors.name.message}</ErrorMessage>}
            </Field>

            <Field>
              <Label>Email *</Label>
              <Input
                {...register('email')}
                type="email"
                placeholder="jane@example.com"
                data-invalid={errors.email ? true : undefined}
              />
              {errors.email && <ErrorMessage>{errors.email.message}</ErrorMessage>}
            </Field>

            <Field>
              <div className="flex items-baseline justify-between">
                <Label>Role *</Label>
                {roles.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setRoleDrawerOpen(true)}
                    className="text-xs font-normal text-indigo-600 hover:underline dark:text-indigo-400"
                  >
                    + Add new
                  </button>
                )}
              </div>
              {props.mode === 'create' && roles.length === 1 ? (
                <>
                  <input type="hidden" {...register('participantRole', { valueAsNumber: true })} />
                  <p className="py-2 text-sm/6 text-zinc-950 dark:text-white">{roles[0].name}</p>
                </>
              ) : roles.length === 0 ? (
                <p className="py-2 text-sm/6 text-zinc-500 dark:text-zinc-400">
                  There are no roles yet.{' '}
                  <button
                    type="button"
                    onClick={() => setRoleDrawerOpen(true)}
                    className="text-indigo-600 hover:underline dark:text-indigo-400"
                  >
                    Create a role
                  </button>
                  .
                </p>
              ) : (
                <Controller
                  name="participantRole"
                  control={control}
                  render={({ field }) => (
                    <Select
                      {...field}
                      value={field.value ?? ''}
                      onChange={(e) =>
                        field.onChange(e.target.value ? Number(e.target.value) : undefined)
                      }
                      data-invalid={errors.participantRole ? true : undefined}
                    >
                      <option value="">Select role</option>
                      {roles.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                    </Select>
                  )}
                />
              )}
              {errors.participantRole && (
                <ErrorMessage>{errors.participantRole.message}</ErrorMessage>
              )}
            </Field>

            <Field>
              <Label>Status</Label>
              <Select {...register('status')} data-invalid={errors.status ? true : undefined}>
                <option value="not-approved">Not approved</option>
                <option value="approved">Approved</option>
                <option value="need-info">Need info</option>
                <option value="cancelled">Cancelled</option>
              </Select>
              {errors.status && <ErrorMessage>{errors.status.message}</ErrorMessage>}
            </Field>
          </div>
        </section>

        <Divider className="my-10" soft />

        {/* Profile */}
        <section className={sectionClassName}>
          <div className="space-y-1">
            <Subheading>Profile</Subheading>
            <Text>Upload a profile image for this participant. JPG, PNG or WebP · Max 5 MB.</Text>
          </div>
          <div>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isPending}
              className="group relative flex size-32 aspect-square items-center justify-center overflow-hidden rounded-full border-2 border-dashed border-muted-foreground/25 bg-muted/50 text-muted-foreground transition-colors hover:border-muted-foreground/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 disabled:pointer-events-none"
              aria-label={imagePreview ? 'Change profile image' : 'Upload profile image'}
            >
              {imagePreview ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={imagePreview}
                    alt="Profile preview"
                    className="absolute inset-0 h-full w-full object-cover"
                    onLoad={() => setImageLoading(false)}
                    onError={() => setImageLoading(false)}
                  />
                  {imageLoading && (
                    <Skeleton className="absolute inset-0 z-10 size-full rounded-full" />
                  )}
                  <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/0 text-white opacity-0 transition-opacity group-hover:bg-black/40 group-hover:opacity-100">
                    <Upload className="size-8" />
                  </span>
                </>
              ) : (
                <span className="flex flex-col items-center gap-1 p-4">
                  <Upload className="size-8" />
                  <span className="text-xs font-medium">Upload</span>
                </span>
              )}
            </button>
            {imagePreview && (
              <Button
                type="button"
                plain
                onClick={removeImage}
                disabled={isPending}
                className="mt-3 block"
              >
                Remove image
              </Button>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={handleImageChange}
            />
            {imageError && (
              <p className="mt-2 text-sm text-red-600 dark:text-red-400">{imageError}</p>
            )}
          </div>
        </section>

        <Divider className="my-10" soft />

        {/* Contact */}
        <section className={sectionClassName}>
          <div className="space-y-1">
            <Subheading>Contact</Subheading>
            <Text>Optional contact details for this participant.</Text>
          </div>
          <div className="space-y-6">
            <Field>
              <Label>Country</Label>
              <Controller
                name="country"
                control={control}
                render={({ field }) => (
                  <Select
                    {...field}
                    value={field.value ?? ''}
                    onChange={(event) => {
                      field.onChange(event.target.value)
                      setPhoneCountryCode(getCountryDialingCode(event.target.value))
                    }}
                    data-invalid={errors.country ? true : undefined}
                  >
                    <option value="">Select country</option>
                    {COUNTRY_OPTIONS.map((country) => (
                      <option key={country.name} value={country.name}>
                        {country.name}
                      </option>
                    ))}
                  </Select>
                )}
              />
              {errors.country && <ErrorMessage>{errors.country.message}</ErrorMessage>}
            </Field>

            <Field>
              <Label>Phone number</Label>
              <div className="grid grid-cols-3 gap-2">
                <Select
                  className="w-full"
                  value={phoneCountryCode}
                  onChange={(event) => setPhoneCountryCode(event.target.value)}
                  aria-label="Country dialing code"
                >
                  <option value="">Code</option>
                  {COUNTRY_OPTIONS.map((country) => (
                    <option key={country.name} value={country.dialingCode}>
                      {getCountryFlag(country.isoCode)} {country.dialingCode}
                    </option>
                  ))}
                </Select>
                <Input
                  {...register('phoneNumber')}
                  className="col-span-2"
                  type="tel"
                  placeholder="555 000 0000"
                  data-invalid={errors.phoneNumber ? true : undefined}
                />
              </div>
              {errors.phoneNumber && <ErrorMessage>{errors.phoneNumber.message}</ErrorMessage>}
            </Field>
          </div>
        </section>

        <Divider className="my-10" soft />

        {/* Company */}
        <section className={sectionClassName}>
          <div className="space-y-1">
            <Subheading>Company</Subheading>
            <Text>Affiliation details for this participant.</Text>
          </div>
          <div className="space-y-6">
            <Field>
              <Label>Company name</Label>
              <Input
                {...register('companyName')}
                placeholder="Acme Corp"
                data-invalid={errors.companyName ? true : undefined}
              />
              {errors.companyName && <ErrorMessage>{errors.companyName.message}</ErrorMessage>}
            </Field>

            <Field>
              <Label>Position / title</Label>
              <Input
                {...register('companyPosition')}
                placeholder="CTO"
                data-invalid={errors.companyPosition ? true : undefined}
              />
              {errors.companyPosition && (
                <ErrorMessage>{errors.companyPosition.message}</ErrorMessage>
              )}
            </Field>

            <Field>
              <Label>Website</Label>
              <Input
                {...register('companyWebsite')}
                placeholder="https://example.com"
                data-invalid={errors.companyWebsite ? true : undefined}
              />
              {errors.companyWebsite && (
                <ErrorMessage>{errors.companyWebsite.message}</ErrorMessage>
              )}
            </Field>
          </div>
        </section>

        <Divider className="my-10" soft />

        {/* Biography */}
        <section className={sectionClassName}>
          <div className="space-y-1">
            <Subheading>Biography</Subheading>
            <Text>Short bio shown on public profiles.</Text>
          </div>
          <div>
            <Field>
              <Textarea
                {...register('biography')}
                placeholder="Brief bio…"
                rows={4}
                data-invalid={errors.biography ? true : undefined}
              />
              {errors.biography && <ErrorMessage>{errors.biography.message}</ErrorMessage>}
            </Field>
          </div>
        </section>

        <Divider className="my-10" soft />

        {/* Presentation */}
        <section className={sectionClassName}>
          <div className="space-y-1">
            <Subheading>Presentation</Subheading>
            <Text>Talk or session details, if applicable.</Text>
          </div>
          <div className="space-y-6">
            <Field>
              <Label>Topic</Label>
              <Input
                {...register('presentationTopic')}
                placeholder="Topic title"
                data-invalid={errors.presentationTopic ? true : undefined}
              />
              {errors.presentationTopic && (
                <ErrorMessage>{errors.presentationTopic.message}</ErrorMessage>
              )}
            </Field>

            <Field>
              <Label>Summary</Label>
              <Textarea
                {...register('presentationSummary')}
                placeholder="Brief description of the presentation…"
                rows={3}
                data-invalid={errors.presentationSummary ? true : undefined}
              />
              {errors.presentationSummary && (
                <ErrorMessage>{errors.presentationSummary.message}</ErrorMessage>
              )}
            </Field>

            <Field>
              <Label>Technical requirements</Label>
              <Textarea
                {...register('technicalRequirements')}
                placeholder="Microphone, projector…"
                rows={2}
                data-invalid={errors.technicalRequirements ? true : undefined}
              />
              {errors.technicalRequirements && (
                <ErrorMessage>{errors.technicalRequirements.message}</ErrorMessage>
              )}
            </Field>
          </div>
        </section>

        <Divider className="my-10" soft />

        {/* Internal notes */}
        <section className={sectionClassName}>
          <div className="space-y-1">
            <Subheading>Internal notes</Subheading>
            <Text>Private notes visible only to your team.</Text>
          </div>
          <div>
            <Field>
              <Textarea
                {...register('internalNotes')}
                placeholder="Any internal notes…"
                rows={3}
                data-invalid={errors.internalNotes ? true : undefined}
              />
              {errors.internalNotes && <ErrorMessage>{errors.internalNotes.message}</ErrorMessage>}
            </Field>
          </div>
        </section>

        {!isDrawerMode && (
          <>
            <Divider className="my-10" soft />
            <div className="flex justify-end gap-4">
              <Button type="button" plain onClick={handleCancel} disabled={isPending}>
                Cancel
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending
                  ? props.mode === 'edit'
                    ? 'Saving…'
                    : 'Creating…'
                  : props.mode === 'edit'
                    ? 'Save changes'
                    : 'Create participant'}
              </Button>
            </div>
          </>
        )}
      </form>
      <CreateParticipantRoleDrawer
        eventId={selectedEventId}
        open={roleDrawerOpen}
        onOpenChange={setRoleDrawerOpen}
        onCreated={(item) => {
          setRoles((prev) => [...prev, item])
          setValue('participantRole', item.id)
        }}
      />
    </>
  )
}
