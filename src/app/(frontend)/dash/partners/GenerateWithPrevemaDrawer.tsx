'use client'

import { useEffect, useState } from 'react'
import { AlertCircle, CheckCircle2, Image as ImageIcon, Loader2, XCircle } from 'lucide-react'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'

interface ImageTemplateRole {
  id: number | string
  name: string
}

interface ImageTemplate {
  id: number | string
  name: string
  width?: number
  height?: number
  previewImage?: string | null
  elements?: any[]
  participantRole?: ImageTemplateRole[]
  partnerType?: ImageTemplateRole[]
}

interface ImageProgress {
  current: number
  total: number
}

type RunResult =
  | { kind: 'success'; message: string; details?: string }
  | { kind: 'partial'; message: string; details?: string }
  | { kind: 'error'; message: string; details?: string }

interface GenerateWithPrevemaDrawerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  partnerIds: string[]
  organizationId: string | null
  partnerTypeIds: (number | string)[]
}

export function GenerateWithPrevemaDrawer({
  open,
  onOpenChange,
  partnerIds,
  organizationId,
  partnerTypeIds,
}: GenerateWithPrevemaDrawerProps) {
  const [imageTemplates, setImageTemplates] = useState<ImageTemplate[]>([])
  const [loadingImage, setLoadingImage] = useState(false)

  const [busyTemplateId, setBusyTemplateId] = useState<string | null>(null)
  const [imageProgress, setImageProgress] = useState<ImageProgress | null>(null)
  const [result, setResult] = useState<RunResult | null>(null)

  useEffect(() => {
    if (!open) {
      setBusyTemplateId(null)
      setImageProgress(null)
      setResult(null)
    }
  }, [open])

  useEffect(() => {
    if (!open || !organizationId) return

    const fetchImage = async () => {
      setLoadingImage(true)
      try {
        const typeFilter =
          partnerTypeIds.length > 0 ? `&partnerTypes=${partnerTypeIds.join(',')}` : ''
        const res = await fetch(
          `/api/load-image-templates?organization=${organizationId}${typeFilter}`,
          { credentials: 'include' },
        )
        const data = (await res.json()) as { templates?: ImageTemplate[] }
        setImageTemplates(data.templates ?? [])
      } catch (err) {
        console.error('Failed to load image templates', err)
        setImageTemplates([])
      } finally {
        setLoadingImage(false)
      }
    }

    void fetchImage()
  }, [open, organizationId, partnerTypeIds])

  const isBusy = busyTemplateId !== null

  const handleGenerateImage = async (template: ImageTemplate) => {
    setBusyTemplateId(String(template.id))
    setResult(null)
    setImageProgress({ current: 0, total: partnerIds.length })

    try {
      const [{ ClientImageGenerationService }, { ClientZipArchiveService }] = await Promise.all([
        import('@/services/clientImageGeneration'),
        import('@/services/clientZipArchive'),
      ])

      const partners = await Promise.all(
        partnerIds.map((id) =>
          fetch(`/api/partners/${id}?depth=2`, { credentials: 'include' }).then((r) => r.json()),
        ),
      )

      const imageService = new ClientImageGenerationService()
      const zipService = new ClientZipArchiveService()

      const generatedImages = await imageService.generateImages(
        partners,
        template as any,
        (current, total) => setImageProgress({ current, total }),
      )

      const successful = generatedImages.filter((img: any) => img.success)
      const failed = generatedImages.filter((img: any) => !img.success)

      if (successful.length === 0) {
        setResult({
          kind: 'error',
          message: 'Failed to generate any images.',
          details: failed[0]?.error,
        })
        return
      }

      const triggerDownload = (blob: Blob, fileName: string) => {
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = fileName
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        URL.revokeObjectURL(url)
      }

      if (successful.length === 1) {
        triggerDownload(successful[0].blob, successful[0].fileName)
      } else {
        const zipBlob = await zipService.createZip(
          successful.map((img: any) => ({ blob: img.blob, fileName: img.fileName })),
        )
        triggerDownload(zipBlob, zipService.generateZipFilename(template.name))
      }

      setResult(
        failed.length === 0
          ? {
              kind: 'success',
              message: `Generated ${successful.length} image${successful.length !== 1 ? 's' : ''}.`,
              details:
                successful.length > 1
                  ? 'Downloaded as ZIP.'
                  : `Downloaded ${successful[0].fileName}.`,
            }
          : {
              kind: 'partial',
              message: `Generated ${successful.length} of ${successful.length + failed.length}.`,
              details: `${failed.length} failed.`,
            },
      )
    } catch (err) {
      setResult({
        kind: 'error',
        message: 'Image generation failed',
        details: err instanceof Error ? err.message : 'Unknown error',
      })
    } finally {
      setBusyTemplateId(null)
    }
  }

  const count = partnerIds.length

  return (
    <Sheet open={open} onOpenChange={(o) => (!isBusy || o ? onOpenChange(o) : null)}>
      <SheetContent side="right" className="w-full sm:max-w-lg flex flex-col p-0">
        <SheetHeader className="border-b px-5 py-4">
          <SheetTitle>Create design</SheetTitle>
          <SheetDescription>
            Generating for {count} partner{count !== 1 ? 's' : ''}.
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          <div className="space-y-2">
            {loadingImage ? (
              <LoadingState label="Loading image templates…" />
            ) : imageTemplates.length === 0 ? (
              <EmptyState message="No image templates found for this partner type." />
            ) : (
              imageTemplates.map((t) => (
                <TemplateRow
                  key={t.id}
                  title={t.name}
                  subtitle={t.width && t.height ? `${t.width} × ${t.height} px` : undefined}
                  preview={t.previewImage || undefined}
                  tags={t.partnerType?.map((r) => ({ label: r.name }))}
                  actionLabel="Generate"
                  onAction={() => handleGenerateImage(t)}
                  disabled={isBusy}
                  busy={busyTemplateId === String(t.id)}
                />
              ))
            )}
          </div>

          {imageProgress && busyTemplateId && (
            <ProgressBlock
              label={`Generating ${imageProgress.current} of ${imageProgress.total}`}
              current={imageProgress.current}
              total={imageProgress.total}
            />
          )}

          {result && <ResultBlock result={result} />}
        </div>
      </SheetContent>
    </Sheet>
  )
}

function LoadingState({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-2 text-sm text-muted-foreground py-6">
      <Loader2 className="size-4 animate-spin" />
      <span>{label}</span>
    </div>
  )
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="flex items-start gap-2 rounded-md border border-yellow-200 bg-yellow-50 p-3 text-sm text-yellow-800 dark:border-yellow-900 dark:bg-yellow-950/20 dark:text-yellow-200">
      <AlertCircle className="size-4 mt-0.5 shrink-0" />
      <span>{message}</span>
    </div>
  )
}

interface TemplateRowTag {
  label: string
}

interface TemplateRowProps {
  title: string
  subtitle?: string
  preview?: string
  tags?: TemplateRowTag[]
  actionLabel: string
  onAction: () => void
  disabled?: boolean
  busy?: boolean
}

function TemplateRow({ title, subtitle, preview, tags, actionLabel, onAction, disabled, busy }: TemplateRowProps) {
  return (
    <div className="flex items-center gap-3 rounded-md border p-3">
      {preview ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={preview} alt="" className="size-12 shrink-0 rounded object-cover bg-muted" />
      ) : (
        <div className="flex size-12 shrink-0 items-center justify-center rounded bg-muted text-muted-foreground">
          <ImageIcon className="size-5" />
        </div>
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{title}</p>
        {subtitle && <p className="truncate text-xs text-muted-foreground">{subtitle}</p>}
        {tags && tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-1.5">
            {tags.map((tag, i) => (
              <Badge key={i} variant="secondary" className="text-[10px] px-1.5 py-0">
                {tag.label}
              </Badge>
            ))}
          </div>
        )}
      </div>
      <Button size="sm" onClick={onAction} disabled={disabled}>
        {busy ? <Loader2 className="size-4 animate-spin" /> : actionLabel}
      </Button>
    </div>
  )
}

function ProgressBlock({ label, current, total }: { label: string; current: number; total: number }) {
  const pct = total > 0 ? (current / total) * 100 : 0
  return (
    <div className="space-y-2 rounded-md border bg-secondary/40 p-3">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium">{label}</span>
        <span className="text-muted-foreground">{Math.round(pct)}%</span>
      </div>
      <Progress value={pct} className="h-2" />
    </div>
  )
}

function ResultBlock({ result }: { result: RunResult }) {
  const Icon =
    result.kind === 'success' ? CheckCircle2 : result.kind === 'partial' ? AlertCircle : XCircle
  const cls =
    result.kind === 'success'
      ? 'border-green-200 bg-green-50 text-green-800 dark:border-green-900 dark:bg-green-950/20 dark:text-green-200'
      : result.kind === 'partial'
        ? 'border-yellow-200 bg-yellow-50 text-yellow-800 dark:border-yellow-900 dark:bg-yellow-950/20 dark:text-yellow-200'
        : 'border-red-200 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-950/20 dark:text-red-200'
  return (
    <div className={`flex items-start gap-2 rounded-md border p-3 text-sm ${cls}`}>
      <Icon className="size-4 mt-0.5 shrink-0" />
      <div className="flex-1">
        <p className="font-medium">{result.message}</p>
        {result.details && <p className="text-xs mt-1 opacity-80">{result.details}</p>}
      </div>
    </div>
  )
}
