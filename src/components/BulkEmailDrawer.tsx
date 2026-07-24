'use client'

import { useState, useEffect } from 'react'
import { Mail, CheckCircle2, XCircle, AlertCircle, Loader2 } from 'lucide-react'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'

interface BulkEmailDrawerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  participantIds: string[]
  organizationId: string
  entityType?: 'participant' | 'partner'
}

export function BulkEmailDrawer({
  open,
  onOpenChange,
  participantIds,
  organizationId,
  entityType = 'participant',
}: BulkEmailDrawerProps) {
  const entityLabel = entityType === 'partner' ? 'Partner' : 'Participant'
  const entityLabelPlural = entityType === 'partner' ? 'Partners' : 'Participants'

  const [templates, setTemplates] = useState<any[]>([])
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('')
  const [loading, setLoading] = useState(false)
  const [sending, setSending] = useState(false)
  const [result, setResult] = useState<any>(null)
  const [progress, setProgress] = useState<{
    sentCount: number
    leftCount: number
    totalCount: number
    currentEmail: string
    successCount: number
    failureCount: number
  } | null>(null)

  useEffect(() => {
    if (!open) {
      setSelectedTemplateId('')
      setResult(null)
      setProgress(null)
      return
    }

    const fetchTemplates = async () => {
      setLoading(true)
      try {
        const res = await fetch(
          `/api/email-templates?where[organization][equals]=${organizationId}&where[isActive][equals]=true&limit=100`,
        )
        if (!res.ok) throw new Error(`${res.status} ${res.statusText}`)
        const data = (await res.json()) as { docs?: any[] }
        setTemplates(data.docs ?? [])
      } catch (err) {
        console.error('Failed to fetch email templates', err)
        setTemplates([])
      } finally {
        setLoading(false)
      }
    }

    void fetchTemplates()
  }, [open, organizationId])

  const handleSend = async () => {
    if (!selectedTemplateId) return

    setSending(true)
    setResult(null)
    setProgress(null)

    try {
      const body: any = { templateId: selectedTemplateId, organizationId }
      if (entityType === 'partner') {
        body.partnerIds = participantIds
      } else {
        body.participantIds = participantIds
      }

      const res = await fetch('/api/send-manual-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })

      if (!res.body) throw new Error('No response body')

      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() ?? ''

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue
          try {
            const data = JSON.parse(line.slice(6))
            if (data.type === 'progress') {
              setProgress({
                sentCount: data.sentCount,
                leftCount: data.leftCount,
                totalCount: data.totalCount,
                currentEmail: data.currentEmail,
                successCount: data.successCount,
                failureCount: data.failureCount,
              })
            } else if (data.type === 'complete') {
              setResult(data)
              if (data.success) {
                setTimeout(() => onOpenChange(false), 3000)
              }
            }
          } catch {
            // ignore malformed SSE line
          }
        }
      }
    } catch (err) {
      setResult({
        success: false,
        error: err instanceof Error ? err.message : 'Unknown error',
      })
    } finally {
      setSending(false)
    }
  }

  return (
    <Sheet open={open} onOpenChange={(o) => (!sending || o ? onOpenChange(o) : null)}>
      <SheetContent side="right" className="w-full sm:max-w-lg flex flex-col p-0">
        <SheetHeader className="border-b px-5 py-4">
          <SheetTitle className="flex items-center gap-2">
            <Mail className="size-5 text-primary" />
            Send emails
          </SheetTitle>
          <SheetDescription>
            {participantIds.length} {participantIds.length === 1 ? entityLabel : entityLabelPlural} selected
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {loading && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground py-6">
              <Loader2 className="size-4 animate-spin" />
              <span>Loading templates…</span>
            </div>
          )}

          {!loading && templates.length === 0 && (
            <div className="flex items-start gap-3 rounded-md border border-yellow-200 bg-yellow-50 p-3 text-sm text-yellow-800 dark:border-yellow-900 dark:bg-yellow-950/20 dark:text-yellow-200">
              <AlertCircle className="size-4 mt-0.5 shrink-0" />
              <div>
                <p className="font-medium">No active email templates found</p>
                <p className="mt-1 opacity-80">
                  Create an active email template for this organization before sending emails.
                </p>
              </div>
            </div>
          )}

          {!loading && templates.length > 0 && (
            <div className="space-y-2">
              <Label htmlFor="bulk-email-template">Email template</Label>
              <select
                id="bulk-email-template"
                value={selectedTemplateId}
                onChange={(e) => setSelectedTemplateId(e.target.value)}
                disabled={sending}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <option value="">— Choose a template —</option>
                {templates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} — {t.subject}
                  </option>
                ))}
              </select>
            </div>
          )}

          {selectedTemplateId && (
            <div className="flex items-start gap-3 rounded-md border border-blue-200 bg-blue-50 p-3 text-sm text-blue-800 dark:border-blue-900 dark:bg-blue-950/20 dark:text-blue-200">
              <AlertCircle className="size-4 mt-0.5 shrink-0" />
              <p>
                <strong>Note:</strong> Variables are automatically populated from each{' '}
                {entityType === 'partner'
                  ? "partner's data (company name, contact person, email, etc.)."
                  : "participant's data (name, email, event, status, etc.)."}
              </p>
            </div>
          )}

          {progress && (
            <div className="space-y-3 rounded-md border bg-secondary/40 p-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium">
                  Sending {progress.sentCount} of {progress.totalCount}
                </span>
                <span className="text-muted-foreground">
                  {Math.round((progress.sentCount / progress.totalCount) * 100)}%
                </span>
              </div>
              <Progress value={(progress.sentCount / progress.totalCount) * 100} className="h-2" />
              <div className="flex flex-col gap-1">
                {progress.successCount > 0 && (
                  <div className="flex items-center gap-2 text-xs text-green-700 dark:text-green-400">
                    <CheckCircle2 className="size-3.5" />
                    <span>{progress.successCount} successful</span>
                  </div>
                )}
                {progress.failureCount > 0 && (
                  <div className="flex items-center gap-2 text-xs text-red-700 dark:text-red-400">
                    <XCircle className="size-3.5" />
                    <span>{progress.failureCount} failed</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {result && (
            <div
              className={`flex items-start gap-3 rounded-md border p-3 text-sm ${
                result.success
                  ? 'border-green-200 bg-green-50 text-green-800 dark:border-green-900 dark:bg-green-950/20 dark:text-green-200'
                  : 'border-red-200 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-950/20 dark:text-red-200'
              }`}
            >
              {result.success ? (
                <CheckCircle2 className="size-4 mt-0.5 shrink-0" />
              ) : (
                <XCircle className="size-4 mt-0.5 shrink-0" />
              )}
              <div>
                {result.success ? (
                  <>
                    <p className="font-medium">
                      Sent to {result.summary?.successful ?? 0} of {result.summary?.total ?? 0}{' '}
                      {(result.summary?.total ?? 0) === 1
                        ? entityLabel.toLowerCase()
                        : entityLabelPlural.toLowerCase()}
                      .
                    </p>
                    {result.summary?.failed > 0 && (
                      <p className="text-xs mt-1 opacity-80">
                        {result.summary.failed} email(s) failed. Check email logs for details.
                      </p>
                    )}
                  </>
                ) : (
                  <>
                    <p className="font-medium">Failed to send emails</p>
                    {result.error && (
                      <p className="text-xs mt-1 opacity-80">{result.error}</p>
                    )}
                  </>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="border-t px-5 py-4 flex items-center justify-end gap-3">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={sending}>
            {result?.success ? 'Close' : 'Cancel'}
          </Button>
          <Button onClick={handleSend} disabled={!selectedTemplateId || sending || loading}>
            {sending ? (
              <>
                <Loader2 className="size-4 animate-spin mr-2" />
                Sending…
              </>
            ) : (
              <>
                <Mail className="size-4 mr-2" />
                Send to {participantIds.length}
              </>
            )}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  )
}
