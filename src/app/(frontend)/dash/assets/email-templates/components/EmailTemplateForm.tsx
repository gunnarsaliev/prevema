'use client'

import { useRouter } from 'next/navigation'
import { useState, useEffect, useRef } from 'react'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Underline from '@tiptap/extension-underline'
import Link from '@tiptap/extension-link'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  Loader2,
  Mail,
  Sparkles,
  StopCircle,
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Link as LinkIcon,
  Settings,
  Zap,
  Variable,
  Check,
  PanelRightClose,
  PanelRightOpen,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useEmailGeneration } from '@/hooks/useEmailGeneration'
import { getAllVariables } from '@/services/emailVariables'

import { emailTemplateSchema, type EmailTemplateFormValues } from '@/lib/schemas/emailTemplate'
import { Button } from '@/components/ui/button'
import { RainbowButton } from '@/components/ui/rainbow-button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldSet,
  FieldLegend,
} from '@/components/ui/field'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'

type Props =
  | {
      mode: 'create'
      displayMode?: 'simple' | 'advanced'
      organizationId: string | number
      onSuccess?: (data: { id: number; name: string }) => void
      disableRedirect?: boolean
    }
  | {
      mode: 'edit'
      templateId: string
      defaultValues: EmailTemplateFormValues
      displayMode?: 'simple' | 'advanced'
      organizations?: Array<{ id: string | number; name: string }>
      onSuccess?: (data: { id: number; name: string }) => void
      disableRedirect?: boolean
    }

function RichTextEditor({
  value,
  onChange,
  placeholder,
  invalid,
  onInsertVariable,
}: {
  value: string
  onChange: (value: string) => void
  placeholder: string
  invalid: boolean
  onInsertVariable: (insert: (variable: string) => void) => void
}) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [StarterKit, Underline, Link.configure({ openOnClick: false })],
    content: value,
    editorProps: {
      attributes: {
        class:
          'min-h-[200px] rounded-b-md bg-background px-4 py-3 text-sm outline-none prose prose-sm dark:prose-invert max-w-none',
      },
    },
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
  })

  useEffect(() => {
    if (editor && editor.getHTML() !== value) {
      editor.commands.setContent(value || '')
    }
  }, [editor, value])

  useEffect(() => {
    if (editor) {
      onInsertVariable((variable) => editor.chain().focus().insertContent(variable).run())
    }
  }, [editor, onInsertVariable])

  if (!editor) return null

  return (
    <div
      className={cn(
        'overflow-hidden rounded-md border bg-background',
        invalid && 'border-destructive',
      )}
    >
      <div className="flex flex-wrap gap-1 border-b bg-muted/30 p-2">
        <Button
          type="button"
          size="sm"
          variant={editor.isActive('bold') ? 'secondary' : 'ghost'}
          onClick={() => editor.chain().focus().toggleBold().run()}
          className="h-7 w-7 p-0"
          title="Bold"
        >
          <Bold className="size-3.5" />
        </Button>
        <Button
          type="button"
          size="sm"
          variant={editor.isActive('italic') ? 'secondary' : 'ghost'}
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className="h-7 w-7 p-0"
          title="Italic"
        >
          <Italic className="size-3.5" />
        </Button>
        <Button
          type="button"
          size="sm"
          variant={editor.isActive('underline') ? 'secondary' : 'ghost'}
          onClick={() => editor.chain().focus().toggleUnderline().run()}
          className="h-7 w-7 p-0"
          title="Underline"
        >
          <UnderlineIcon className="size-3.5" />
        </Button>
        <Button
          type="button"
          size="sm"
          variant={editor.isActive('link') ? 'secondary' : 'ghost'}
          onClick={() => {
            const href = window.prompt('Enter URL')
            if (href) editor.chain().focus().setLink({ href }).run()
          }}
          className="h-7 w-7 p-0"
          title="Add link"
        >
          <LinkIcon className="size-3.5" />
        </Button>
      </div>
      <EditorContent editor={editor} />
      {!value && (
        <p className="pointer-events-none -mt-7 px-4 text-sm text-muted-foreground">
          {placeholder}
        </p>
      )}
    </div>
  )
}

export function EmailTemplateForm(props: Props) {
  const router = useRouter()
  const [serverError, setServerError] = useState<string | null>(null)
  const [activeSidebarModule, setActiveSidebarModule] = useState<
    'template' | 'automation' | 'variables'
  >('variables')
  const [copiedVariable, setCopiedVariable] = useState<string | null>(null)
  const insertVariableRef = useRef<(variable: string) => void>(() => {})
  const [isSidebarOpen, setIsSidebarOpen] = useState(true)

  const displayMode = props.displayMode || 'advanced'
  const isSimpleMode = displayMode === 'simple'

  // AI email generation hook
  const {
    content: aiContent,
    isGenerating: isGeneratingAI,
    error: aiError,
    generate: generateAI,
    stop: stopAI,
  } = useEmailGeneration()

  const defaultValues =
    props.mode === 'edit'
      ? props.defaultValues
      : ({
          name: '',
          description: '',
          subject: '',
          htmlBody: '',
          isActive: true,
          triggerEvent: 'none' as const,
          delayMinutes: 0,
        } as EmailTemplateFormValues)

  const {
    handleSubmit,
    control,
    watch,
    setValue,
    formState: { isSubmitting },
  } = useForm<EmailTemplateFormValues>({
    resolver: zodResolver(emailTemplateSchema) as any,
    defaultValues,
    mode: 'onBlur',
  })

  const triggerEvent = watch('triggerEvent')
  const availableVariableGroups = getAllVariables()
  const subject = watch('subject')
  const name = watch('name')

  // Update htmlBody when AI content is generated
  useEffect(() => {
    if (aiContent) {
      setValue('htmlBody', aiContent, { shouldValidate: true, shouldDirty: true })
    }
  }, [aiContent, setValue])

  // Function to handle AI generation
  const handleGenerateAI = async () => {
    await generateAI({
      subject: subject || undefined,
      description: name || undefined,
      triggerEvent: triggerEvent || 'none',
    })
  }

  const insertVariable = (variableKey: string) => {
    insertVariableRef.current(`{{${variableKey}}}`)
    setCopiedVariable(variableKey)
    window.setTimeout(() => setCopiedVariable(null), 2000)
  }

  const onSubmit = async (values: EmailTemplateFormValues) => {
    setServerError(null)
    try {
      const url =
        props.mode === 'edit' ? `/api/email-templates/${props.templateId}` : '/api/email-templates'
      const method = props.mode === 'edit' ? 'PATCH' : 'POST'

      // Convert htmlBody to Lexical format
      const htmlBodyLexical = {
        root: {
          type: 'root',
          format: '',
          indent: 0,
          version: 1,
          children: [
            {
              type: 'paragraph',
              format: '',
              indent: 0,
              version: 1,
              children: [
                {
                  type: 'text',
                  format: 0,
                  detail: 0,
                  mode: 'normal',
                  style: '',
                  text: values.htmlBody,
                  version: 1,
                },
              ],
              direction: 'ltr',
            },
          ],
          direction: 'ltr',
        },
      }

      const payload = {
        ...values,
        organization: props.mode === 'create' ? props.organizationId : undefined,
        htmlBody: htmlBodyLexical,
        automationTriggers: {
          triggerEvent: values.triggerEvent,
          statusFilter: values.statusFilter,
          customTriggerName: values.customTriggerName,
          delayMinutes: values.delayMinutes,
          conditions: values.conditions,
        },
      }

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        const message =
          data?.errors?.[0]?.message ?? data?.error ?? `Request failed (${res.status})`
        throw new Error(message)
      }

      const responseData = await res.json()
      const templateId = responseData.doc?.id || responseData.id
      const templateName = responseData.doc?.name || responseData.name || values.name

      // Call onSuccess callback if provided
      if (props.onSuccess) {
        props.onSuccess({ id: templateId, name: templateName })
      }

      // Only redirect if not disabled
      if (!props.disableRedirect) {
        router.push('/dash/assets')
        router.refresh()
      }
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Unexpected error')
    }
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="mx-auto flex max-w-6xl flex-col gap-8 lg:flex-row"
    >
      <div className="min-w-0 flex-1 space-y-8">
        {serverError && (
          <p className="text-sm text-destructive bg-destructive/10 rounded-md px-3 py-2">
            {serverError}
          </p>
        )}

        {/* Simple mode header */}
        {isSimpleMode && (
          <div className="flex flex-col items-center gap-3 mb-6">
            <div className="rounded-full bg-primary/10 dark:bg-primary/20 p-4">
              <Mail className="h-8 w-8 text-primary" />
            </div>
            <p className="text-sm text-muted-foreground text-center">
              Create an email template for automated communications
            </p>
            <p className="text-xs text-muted-foreground text-center max-w-md">
              You can use variables like {'{'}
              {'{'} firstName {'}'}
              {'}'} and {'{'}
              {'{'} eventName {'}'}
              {'}'} in your template
            </p>
          </div>
        )}

        {/* Basic Information */}
        {!isSimpleMode && (
          <FieldSet>
            <FieldLegend>Basic Information</FieldLegend>
            <FieldGroup>
              <Controller
                name="name"
                control={control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor={field.name}>Template name *</FieldLabel>
                    <Input
                      {...field}
                      id={field.name}
                      aria-invalid={fieldState.invalid}
                      className="bg-background"
                      placeholder="participant-welcome"
                    />
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />

              <Controller
                name="description"
                control={control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor={field.name}>Description</FieldLabel>
                    <Textarea
                      {...field}
                      value={field.value ?? ''}
                      id={field.name}
                      aria-invalid={fieldState.invalid}
                      className="bg-background"
                      placeholder="What this template is used for..."
                      rows={2}
                    />
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />

              <Controller
                name="isActive"
                control={control}
                render={({ field }) => (
                  <div className="flex items-center justify-between rounded-lg border p-4">
                    <div className="space-y-0.5">
                      <Label htmlFor="isActive" className="text-base">
                        Active
                      </Label>
                      <p className="text-sm text-muted-foreground">
                        Whether this template is active and can be used
                      </p>
                    </div>
                    <Switch id="isActive" checked={field.value} onCheckedChange={field.onChange} />
                  </div>
                )}
              />

              <Controller
                name="isPublic"
                control={control}
                render={({ field }) => (
                  <div className="flex items-center justify-between rounded-lg border p-4">
                    <div className="space-y-0.5">
                      <Label htmlFor="isPublic" className="text-base">
                        Public Template
                      </Label>
                      <p className="text-sm text-muted-foreground">
                        Make this template available to all users across all organizations
                      </p>
                    </div>
                    <Switch id="isPublic" checked={field.value} onCheckedChange={field.onChange} />
                  </div>
                )}
              />

              <Controller
                name="isPremium"
                control={control}
                render={({ field }) => (
                  <div className="flex items-center justify-between rounded-lg border p-4">
                    <div className="space-y-0.5">
                      <Label htmlFor="isPremium" className="text-base">
                        Premium Template
                      </Label>
                      <p className="text-sm text-muted-foreground">
                        Require premium subscription to use this template
                      </p>
                    </div>
                    <Switch id="isPremium" checked={field.value} onCheckedChange={field.onChange} />
                  </div>
                )}
              />
            </FieldGroup>
          </FieldSet>
        )}

        {/* Simple mode - Name field */}
        {isSimpleMode && (
          <Controller
            name="name"
            control={control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor={field.name}>Template name *</FieldLabel>
                <Input
                  {...field}
                  id={field.name}
                  aria-invalid={fieldState.invalid}
                  className="bg-background"
                  placeholder="Welcome Email"
                />
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />
        )}

        {/* Email Content */}
        {!isSimpleMode ? (
          <FieldSet>
            <FieldLegend>Email Content</FieldLegend>
            <FieldGroup>
              <Controller
                name="subject"
                control={control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid && fieldState.isTouched}>
                    <FieldLabel htmlFor={field.name}>Email subject *</FieldLabel>
                    <p className="text-xs text-muted-foreground -mt-1">
                      Use {'{'}
                      {'{'} variable {'}'} {'}'} for dynamic content (Handlebars syntax)
                    </p>
                    <Input
                      {...field}
                      id={field.name}
                      aria-invalid={fieldState.invalid && fieldState.isTouched}
                      className="bg-background"
                      placeholder="Welcome to {{eventName}}"
                    />
                    {fieldState.invalid && fieldState.isTouched && (
                      <FieldError errors={[fieldState.error]} />
                    )}
                  </Field>
                )}
              />

              <Controller
                name="htmlBody"
                control={control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <div className="flex items-center justify-between">
                      <FieldLabel htmlFor={field.name}>Email body *</FieldLabel>
                      <div className="flex gap-2">
                        {isGeneratingAI ? (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={stopAI}
                            disabled={isSubmitting}
                            className="h-7"
                          >
                            <StopCircle className="mr-1.5 h-3.5 w-3.5" />
                            Stop
                          </Button>
                        ) : (
                          <RainbowButton
                            onClick={handleGenerateAI}
                            disabled={isSubmitting}
                            className="h-7 text-sm px-3"
                          >
                            <Sparkles className="mr-1.5 h-3.5 w-3.5" />
                            Generate with Prevema
                          </RainbowButton>
                        )}
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground -mt-1">
                      Use {'{'}
                      {'{'} variable {'}'} {'}'} for dynamic content (Handlebars syntax)
                    </p>
                    {aiError && <p className="text-xs text-destructive">{aiError}</p>}
                    <RichTextEditor
                      value={field.value}
                      onChange={field.onChange}
                      placeholder="Hello {{participantName}}, ..."
                      invalid={fieldState.invalid}
                      onInsertVariable={(insert) => {
                        insertVariableRef.current = insert
                      }}
                    />
                    {isGeneratingAI && (
                      <p className="text-xs text-muted-foreground flex items-center gap-1">
                        <Loader2 className="h-3 w-3 animate-spin" />
                        Generating email content...
                      </p>
                    )}
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />
            </FieldGroup>
          </FieldSet>
        ) : (
          <>
            <Controller
              name="subject"
              control={control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid && fieldState.isTouched}>
                  <FieldLabel htmlFor={field.name}>Subject *</FieldLabel>
                  <Input
                    {...field}
                    id={field.name}
                    aria-invalid={fieldState.invalid && fieldState.isTouched}
                    className="bg-background"
                    placeholder="Welcome to our event!"
                  />
                  {fieldState.invalid && fieldState.isTouched && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />

            <Controller
              name="htmlBody"
              control={control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <div className="flex items-center justify-between">
                    <FieldLabel htmlFor={field.name}>Message *</FieldLabel>
                    <div className="flex gap-2">
                      {isGeneratingAI ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={stopAI}
                          disabled={isSubmitting}
                          className="h-7"
                        >
                          <StopCircle className="mr-1.5 h-3.5 w-3.5" />
                          Stop
                        </Button>
                      ) : (
                        <RainbowButton
                          onClick={handleGenerateAI}
                          disabled={isSubmitting}
                          className="h-7 text-sm px-3"
                        >
                          <Sparkles className="mr-1.5 h-3.5 w-3.5" />
                          Generate with Prevema
                        </RainbowButton>
                      )}
                    </div>
                  </div>
                  {aiError && <p className="text-xs text-destructive">{aiError}</p>}
                  <RichTextEditor
                    value={field.value}
                    onChange={field.onChange}
                    placeholder="Enter your email message..."
                    invalid={fieldState.invalid}
                    onInsertVariable={(insert) => {
                      insertVariableRef.current = insert
                    }}
                  />
                  {isGeneratingAI && (
                    <p className="text-xs text-muted-foreground flex items-center gap-1">
                      <Loader2 className="h-3 w-3 animate-spin" />
                      Generating email content...
                    </p>
                  )}
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                  <p className="text-xs text-muted-foreground">
                    Available variables: firstName, lastName, email, eventName, eventDate,
                    organizationName
                  </p>
                </Field>
              )}
            />
          </>
        )}

        {/* Automation Settings - Only in advanced mode */}
        {!isSimpleMode && (
          <FieldSet>
            <FieldLegend>Automation Settings</FieldLegend>
            <FieldGroup>
              <Controller
                name="triggerEvent"
                control={control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="triggerEvent">Trigger event</FieldLabel>
                    <p className="text-xs text-muted-foreground -mt-1">
                      Select the event that triggers this email template
                    </p>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger
                        id="triggerEvent"
                        ref={field.ref}
                        aria-invalid={fieldState.invalid}
                      >
                        <SelectValue placeholder="Select trigger" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">None - Manual Only</SelectItem>
                        <SelectItem value="participant.created">Participant Created</SelectItem>
                        <SelectItem value="participant.updated">Participant Updated</SelectItem>
                        <SelectItem value="partner.invited">Partner Invited</SelectItem>
                        <SelectItem value="event.published">Event Published</SelectItem>
                        <SelectItem value="form.submitted">Form Submitted</SelectItem>
                        <SelectItem value="custom">Custom Trigger</SelectItem>
                      </SelectContent>
                    </Select>
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />

              {triggerEvent === 'custom' && (
                <Controller
                  name="customTriggerName"
                  control={control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor={field.name}>Custom trigger name</FieldLabel>
                      <Input
                        {...field}
                        value={field.value ?? ''}
                        id={field.name}
                        aria-invalid={fieldState.invalid}
                        className="bg-background"
                        placeholder="my.custom.trigger"
                      />
                      {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                    </Field>
                  )}
                />
              )}

              <Controller
                name="delayMinutes"
                control={control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor={field.name}>Delay (minutes)</FieldLabel>
                    <p className="text-xs text-muted-foreground -mt-1">
                      Delay in minutes before sending (0 for immediate)
                    </p>
                    <Input
                      {...field}
                      id={field.name}
                      type="number"
                      min={0}
                      onChange={(e) => field.onChange(Number(e.target.value))}
                      aria-invalid={fieldState.invalid}
                      className="bg-background"
                    />
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />

              <Controller
                name="conditions"
                control={control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor={field.name}>Conditions (JSON)</FieldLabel>
                    <p className="text-xs text-muted-foreground -mt-1">
                      Optional JSON conditions for when to send
                    </p>
                    <Textarea
                      {...field}
                      value={field.value ?? ''}
                      id={field.name}
                      aria-invalid={fieldState.invalid}
                      className="bg-background font-mono text-sm"
                      placeholder='{"fieldName": "value"}'
                      rows={3}
                    />
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />
            </FieldGroup>
          </FieldSet>
        )}

        {/* Actions */}
        <div className="flex justify-center gap-3 pt-2">
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {props.mode === 'edit' ? 'Save changes' : 'Save and continue'}
          </Button>
          {!props.disableRedirect && (
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push('/tw/assets')}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
          )}
        </div>
      </div>

      {isSidebarOpen ? (
        <aside className="w-full shrink-0 overflow-hidden rounded-lg border bg-background lg:sticky lg:top-6 lg:w-80 lg:self-start">
          <div className="flex items-center gap-1 border-b p-2">
            <button
              type="button"
              onClick={() => setActiveSidebarModule('variables')}
              className={cn(
                'flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground',
                activeSidebarModule === 'variables' && 'bg-accent text-accent-foreground',
              )}
              title="Available variables"
            >
              <Variable className="size-5" />
            </button>
            <button
              type="button"
              onClick={() => setActiveSidebarModule('template')}
              className={cn(
                'flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground',
                activeSidebarModule === 'template' && 'bg-accent text-accent-foreground',
              )}
              title="Template settings"
            >
              <Settings className="size-5" />
            </button>
            <button
              type="button"
              onClick={() => setActiveSidebarModule('automation')}
              className={cn(
                'flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground',
                activeSidebarModule === 'automation' && 'bg-accent text-accent-foreground',
              )}
              title="Automation settings"
            >
              <Zap className="size-5" />
            </button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setIsSidebarOpen(false)}
              className="ml-auto h-8 w-8 p-0"
              title="Close options"
            >
              <PanelRightClose className="size-4" />
            </Button>
          </div>

          <div className="space-y-5 p-4">
            {activeSidebarModule === 'template' ? (
              <>
                <div>
                  <h2 className="text-sm font-semibold">Template settings</h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Control how this template is available.
                  </p>
                </div>
                <Controller
                  name="isActive"
                  control={control}
                  render={({ field }) => (
                    <div className="flex items-center justify-between gap-4">
                      <Label htmlFor="sidebar-isActive">Active</Label>
                      <Switch
                        id="sidebar-isActive"
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </div>
                  )}
                />
                <Controller
                  name="isPublic"
                  control={control}
                  render={({ field }) => (
                    <div className="flex items-center justify-between gap-4">
                      <Label htmlFor="sidebar-isPublic">Public</Label>
                      <Switch
                        id="sidebar-isPublic"
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </div>
                  )}
                />
                <Controller
                  name="isPremium"
                  control={control}
                  render={({ field }) => (
                    <div className="flex items-center justify-between gap-4">
                      <Label htmlFor="sidebar-isPremium">Premium</Label>
                      <Switch
                        id="sidebar-isPremium"
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </div>
                  )}
                />
              </>
            ) : activeSidebarModule === 'automation' ? (
              <>
                <div>
                  <h2 className="text-sm font-semibold">Automation settings</h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Choose when this email should be sent.
                  </p>
                </div>
                <Controller
                  name="triggerEvent"
                  control={control}
                  render={({ field }) => (
                    <div className="space-y-2">
                      <Label htmlFor="sidebar-triggerEvent">Trigger event</Label>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <SelectTrigger id="sidebar-triggerEvent" ref={field.ref}>
                          <SelectValue placeholder="Select trigger" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">None - Manual Only</SelectItem>
                          <SelectItem value="participant.created">Participant Created</SelectItem>
                          <SelectItem value="participant.updated">Participant Updated</SelectItem>
                          <SelectItem value="partner.invited">Partner Invited</SelectItem>
                          <SelectItem value="event.published">Event Published</SelectItem>
                          <SelectItem value="form.submitted">Form Submitted</SelectItem>
                          <SelectItem value="custom">Custom Trigger</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                />
                {triggerEvent === 'custom' && (
                  <Controller
                    name="customTriggerName"
                    control={control}
                    render={({ field }) => (
                      <div className="space-y-2">
                        <Label htmlFor="sidebar-customTriggerName">Custom trigger</Label>
                        <Input
                          {...field}
                          value={field.value ?? ''}
                          id="sidebar-customTriggerName"
                          placeholder="my.custom.trigger"
                        />
                      </div>
                    )}
                  />
                )}
                <Controller
                  name="delayMinutes"
                  control={control}
                  render={({ field }) => (
                    <div className="space-y-2">
                      <Label htmlFor="sidebar-delayMinutes">Delay (minutes)</Label>
                      <Input
                        {...field}
                        id="sidebar-delayMinutes"
                        type="number"
                        min={0}
                        onChange={(event) => field.onChange(Number(event.target.value))}
                      />
                    </div>
                  )}
                />
              </>
            ) : (
              <>
                <div>
                  <h2 className="text-sm font-semibold">Available variables</h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Click a variable to insert it into the message at your cursor.
                  </p>
                </div>
                <div className="space-y-4">
                  {availableVariableGroups.map((group) =>
                    group.variables.length ? (
                      <div key={group.label} className="space-y-2">
                        <h3 className="text-xs font-medium text-muted-foreground">{group.label}</h3>
                        <div className="grid gap-1.5">
                          {group.variables.map((variable) => {
                            const isCopied = copiedVariable === variable.key
                            return (
                              <button
                                key={`${group.label}-${variable.key}`}
                                type="button"
                                onClick={() => insertVariable(variable.key)}
                                className={cn(
                                  'flex items-center justify-between rounded-md border px-2.5 py-2 text-left font-mono text-xs transition-colors hover:border-primary/50 hover:bg-accent',
                                  isCopied && 'border-primary bg-primary/10 text-primary',
                                )}
                                title={variable.description}
                              >
                                <span>{`{{${variable.key}}}`}</span>
                                {isCopied && <Check className="size-3.5" />}
                              </button>
                            )
                          })}
                        </div>
                      </div>
                    ) : null,
                  )}
                </div>
              </>
            )}
          </div>
        </aside>
      ) : (
        <div className="flex shrink-0 justify-end lg:self-start">
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => setIsSidebarOpen(true)}
            className="h-8 w-8 border p-0"
            title="Open options"
          >
            <PanelRightOpen className="size-4" />
          </Button>
        </div>
      )}
    </form>
  )
}
