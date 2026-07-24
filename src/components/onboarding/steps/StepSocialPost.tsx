'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Image as ImageIcon, Loader2, Palette, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ImageDropzone } from '@/components/ImageDropzone'
import {
  getParticipantRolesAction,
  getPartnerTypesAction,
  recordSocialPostPreferenceAction,
  saveOnboardingImageTemplateAction,
} from '@/app/(frontend)/onboarding/actions'

interface StepSocialPostProps {
  stepIndex: number
  onValidationChange: (stepIndex: number, isValid: boolean) => void
  organizationId: number
  eventId?: number
  participantRoleIds: number[]
  partnerTypeIds: number[]
  onPreferenceSelected?: (preference: 'own' | 'create') => void
  onNext?: () => void
  onComplete?: () => void
}

type RowKind = 'participantRole' | 'partnerType'

interface UploadRow {
  key: string
  kind: RowKind
  id: number
  name: string
  file: File | null
  previewUrl: string | null
}

export const StepSocialPost = ({
  stepIndex,
  onValidationChange,
  organizationId,
  eventId,
  participantRoleIds,
  partnerTypeIds,
  onPreferenceSelected,
  onComplete,
}: StepSocialPostProps) => {
  const router = useRouter()
  const [rows, setRows] = useState<UploadRow[]>([])
  const [isLoadingRows, setIsLoadingRows] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const uploadedCount = useMemo(() => rows.filter((r) => r.file != null).length, [rows])

  // Load participant role + partner type names for the IDs created in the previous step.
  useEffect(() => {
    let cancelled = false

    const load = async () => {
      setIsLoadingRows(true)

      if (!eventId || (participantRoleIds.length === 0 && partnerTypeIds.length === 0)) {
        if (!cancelled) {
          setRows([])
          setIsLoadingRows(false)
        }
        return
      }

      const [rolesRes, typesRes] = await Promise.all([
        participantRoleIds.length > 0
          ? getParticipantRolesAction(organizationId, eventId)
          : Promise.resolve({ success: true as const, data: [] as { id: number; name: string }[] }),
        partnerTypeIds.length > 0
          ? getPartnerTypesAction(organizationId, eventId)
          : Promise.resolve({ success: true as const, data: [] as { id: number; name: string }[] }),
      ])

      if (cancelled) return

      const roleRows: UploadRow[] = (rolesRes.success && rolesRes.data ? rolesRes.data : [])
        .filter((r) => participantRoleIds.includes(r.id))
        .map((r) => ({
          key: `pr-${r.id}`,
          kind: 'participantRole',
          id: r.id,
          name: r.name,
          file: null,
          previewUrl: null,
        }))

      const typeRows: UploadRow[] = (typesRes.success && typesRes.data ? typesRes.data : [])
        .filter((t) => partnerTypeIds.includes(t.id))
        .map((t) => ({
          key: `pt-${t.id}`,
          kind: 'partnerType',
          id: t.id,
          name: t.name,
          file: null,
          previewUrl: null,
        }))

      setRows([...roleRows, ...typeRows])
      setIsLoadingRows(false)
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [organizationId, eventId, participantRoleIds, partnerTypeIds])

  // Skipping is allowed — step is always valid.
  useEffect(() => {
    onValidationChange(stepIndex, true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Revoke all object URLs on unmount.
  useEffect(() => {
    return () => {
      rows.forEach((r) => {
        if (r.previewUrl) URL.revokeObjectURL(r.previewUrl)
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleUpload = (key: string) => async (file: File) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.key !== key) return r
        if (r.previewUrl) URL.revokeObjectURL(r.previewUrl)
        return { ...r, file, previewUrl: URL.createObjectURL(file) }
      }),
    )
    return { success: true }
  }

  const handleClear = (key: string) => () => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.key !== key) return r
        if (r.previewUrl) URL.revokeObjectURL(r.previewUrl)
        return { ...r, file: null, previewUrl: null }
      }),
    )
  }

  const completeAndRedirect = (path: string) => {
    onComplete?.()
    router.push(path)
  }

  const handleFinish = async () => {
    setIsSubmitting(true)
    try {
      await recordSocialPostPreferenceAction(organizationId, 'own')
      onPreferenceSelected?.('own')

      const rowsToSave = rows.filter((r) => r.file != null)
      const failures: string[] = []

      for (const row of rowsToSave) {
        const target =
          row.kind === 'participantRole'
            ? { participantRoleId: row.id, label: row.name }
            : { partnerTypeId: row.id, label: row.name }

        const result = await saveOnboardingImageTemplateAction(
          organizationId,
          row.file as File,
          target,
        )
        if (!result.success) {
          failures.push(`${row.name}: ${result.message || 'unknown error'}`)
        }
      }

      if (failures.length > 0) {
        console.error('Failed to save some image templates:', failures)
        alert(
          `Some templates failed to save:\n${failures.join('\n')}\n\nYou can add them later from the dashboard.`,
        )
      }

      completeAndRedirect('/dash')
    } catch (error) {
      console.error('Error finishing onboarding:', error)
      alert('An error occurred. Please try again.')
      setIsSubmitting(false)
    }
  }

  const handleSkip = () => {
    completeAndRedirect('/dash')
  }

  const finishLabel = isSubmitting
    ? uploadedCount > 0
      ? 'Saving templates…'
      : 'Finishing…'
    : uploadedCount > 0
      ? `Finish onboarding (${uploadedCount} ${uploadedCount === 1 ? 'template' : 'templates'})`
      : 'Finish onboarding'

  return (
    <div className="flex w-full flex-col items-center justify-center">
      <div className="w-full max-w-2xl space-y-6">
        <div className="flex flex-col items-center gap-3 mb-4">
          <div className="rounded-full bg-primary/10 dark:bg-primary/20 p-4">
            <Palette className="h-8 w-8 text-primary" />
          </div>
          <h3 className="text-lg font-semibold text-foreground">Communication design</h3>
          <p className="text-sm text-muted-foreground text-center max-w-md">
            Upload a background design for each guest type. Each uploaded image is saved as an image
            template linked to that role or type. You can skip any and add them later.
          </p>
        </div>

        {isLoadingRows ? (
          <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Loading guest types…</span>
          </div>
        ) : rows.length === 0 ? (
          <div className="rounded-md border border-dashed border-border p-6 text-center">
            <p className="text-sm text-muted-foreground">
              No participant roles or partner types were created in the previous step. You can add
              designs later from the dashboard.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {rows.map((row) => (
              <UploadRowCard
                key={row.key}
                row={row}
                onUpload={handleUpload(row.key)}
                onClear={handleClear(row.key)}
                disabled={isSubmitting}
              />
            ))}
          </div>
        )}

        {/* Primary CTA */}
        <div className="flex justify-center mt-4">
          <Button type="button" onClick={handleFinish} disabled={isSubmitting || isLoadingRows}>
            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {finishLabel}
          </Button>
        </div>

        {/* Skip link (always visible) */}
        <div className="flex justify-center mt-2">
          <button
            type="button"
            onClick={handleSkip}
            disabled={isSubmitting}
            className="text-sm text-muted-foreground hover:text-foreground underline underline-offset-4 disabled:opacity-50"
          >
            Skip this step and take me to the dashboard
          </button>
        </div>
      </div>
    </div>
  )
}

interface UploadRowCardProps {
  row: UploadRow
  onUpload: (file: File) => Promise<{ success: boolean }>
  onClear: () => void
  disabled?: boolean
}

function UploadRowCard({ row, onUpload, onClear, disabled }: UploadRowCardProps) {
  const kindLabel = row.kind === 'participantRole' ? 'Participant role' : 'Partner type'

  return (
    <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
      <div className="flex items-center justify-between gap-3 mb-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-foreground">{row.name}</p>
          <Badge variant="secondary" className="mt-1 text-[10px]">
            {kindLabel}
          </Badge>
        </div>
        {row.file && (
          <button
            type="button"
            onClick={onClear}
            disabled={disabled}
            className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground disabled:opacity-50"
            aria-label="Remove image"
            title="Remove image"
          >
            <X className="h-3.5 w-3.5" />
            Remove
          </button>
        )}
      </div>

      {!row.file || !row.previewUrl ? (
        <ImageDropzone onUpload={onUpload} maxSizeMB={10} variant="wide" />
      ) : (
        <div className="space-y-3">
          <div className="relative overflow-hidden rounded-lg border border-border">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={row.previewUrl}
              alt={`Preview of ${row.name} background`}
              className="w-full h-auto object-contain max-h-56 bg-muted"
            />
          </div>
          <div className="flex items-center gap-3 rounded-md bg-muted/50 border border-border p-3">
            <div className="rounded-full bg-primary/10 p-2 shrink-0">
              <ImageIcon className="h-4 w-4 text-primary" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-foreground">{row.file.name}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {(row.file.size / 1024 / 1024).toFixed(2)} MB
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
