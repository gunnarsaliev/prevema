# Create Design: Template-First Flow Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Reorder the "Create design" drawer on the participants page so the user picks a template first, then selects participants, then generates images.

**Architecture:** The existing `GenerateWithPrevemaDrawer` already handles both steps but in the wrong order (participants → templates). We swap the step order: Step 1 = template selection, Step 2 = participant selection, Step 3 = generate. No new components are needed — only `GenerateWithPrevemaDrawer.tsx` changes.

**Tech Stack:** React, TypeScript, shadcn/ui Sheet/Button/Checkbox/Progress/Badge

## Global Constraints

- No new files unless absolutely necessary
- Keep `AvailableParticipant` interface and all props unchanged — `Team9` must not change
- Keep `GenerateWithPrevemaDrawer` export name and props interface unchanged
- All existing generation logic (`handleGenerateImage`, zip download, progress, result) stays identical

---

### Task 1: Swap step order in GenerateWithPrevemaDrawer

**Files:**
- Modify: `src/app/(frontend)/dash/participants/GenerateWithPrevemaDrawer.tsx`

**Current flow:**
1. If `selectionMode && showSelection` → show participant/role checkboxes → Continue button sets `showSelection = false`
2. If `!showSelection` → show template list → Generate button calls `handleGenerateImage`

**New flow:**
1. Step 1 — Template selection: show template grid, user clicks a template to "select" it (sets `selectedTemplate` state). No Generate button here.
2. Step 2 — Participant selection: same role-filter + checkbox UI as before → Generate button calls `handleGenerateImage(selectedTemplate)`

**State changes needed:**
- Add `selectedTemplate: ImageTemplate | null` state (replaces `busyTemplateId` as the "chosen template" concept — `busyTemplateId` still used only during active generation)
- Change `showSelection` initial value: start on templates (`false` = show templates, `true` = show participant selection). Rename internal logic accordingly — or just invert the condition meaning.
- Easiest rename: introduce a `step` variable of type `'template' | 'participants'`, replacing the `showSelection` boolean.

**Interfaces (no changes to exported types):**

`ImageTemplate` (internal, already defined in the file):
```ts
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
```

**Steps:**

- [ ] **Step 1: Add `selectedTemplate` state and `step` state**

In `GenerateWithPrevemaDrawer`, replace the `showSelection` boolean state with a `step` state and add `selectedTemplate`:

```tsx
const [step, setStep] = useState<'template' | 'participants'>('template')
const [selectedTemplate, setSelectedTemplate] = useState<ImageTemplate | null>(null)
```

Remove the existing:
```tsx
const [showSelection, setShowSelection] = useState(selectionMode)
```

- [ ] **Step 2: Update the reset effect**

Replace the `useEffect` that resets on `open` change. Old code:
```tsx
useEffect(() => {
  if (!open) {
    setBusyTemplateId(null)
    setImageProgress(null)
    setResult(null)
    setShowSelection(selectionMode)
    setSelectedRoleIds(participantRoleIds)
    setSelectedParticipantIds(participantIds)
  }
}, [open, selectionMode, participantIds, participantRoleIds])
```

New code:
```tsx
useEffect(() => {
  if (!open) {
    setBusyTemplateId(null)
    setImageProgress(null)
    setResult(null)
    setStep('template')
    setSelectedTemplate(null)
    setSelectedRoleIds(participantRoleIds)
    setSelectedParticipantIds(participantIds)
  }
}, [open, participantIds, participantRoleIds])
```

- [ ] **Step 3: Update template-loading effect**

The template-loading `useEffect` currently depends on `effectiveParticipantRoleIds` (which changes as participants are selected). Since templates now load first (before participants are chosen), load templates on open using the initial `participantRoleIds` prop instead:

Old:
```tsx
useEffect(() => {
  if (!open || !organizationId) return
  const fetchImage = async () => {
    setLoadingImage(true)
    try {
      const roleFilter =
        effectiveParticipantRoleIds.length > 0
          ? `&participantRoles=${effectiveParticipantRoleIds.join(',')}`
          : ''
      const res = await fetch(
        `/api/load-image-templates?organization=${organizationId}${roleFilter}`,
        { credentials: 'include' },
      )
      ...
    }
  }
  void fetchImage()
}, [open, organizationId, effectiveParticipantRoleIds])
```

New:
```tsx
useEffect(() => {
  if (!open || !organizationId) return
  const fetchImage = async () => {
    setLoadingImage(true)
    try {
      const roleFilter =
        participantRoleIds.length > 0
          ? `&participantRoles=${participantRoleIds.join(',')}`
          : ''
      const res = await fetch(
        `/api/load-image-templates?organization=${organizationId}${roleFilter}`,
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
}, [open, organizationId, participantRoleIds])
```

- [ ] **Step 4: Update `handleGenerateImage` signature**

It's currently called as `handleGenerateImage(t)` from the template row. Keep the signature but now it will be called from the participant step with `selectedTemplate`. No change to the function body needed.

- [ ] **Step 5: Rewrite the JSX body of the drawer**

Replace the entire `<div className="flex-1 overflow-y-auto ...">` content with the new step-based layout:

```tsx
<div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
  {step === 'template' ? (
    <>
      <div className="space-y-2">
        {loadingImage ? (
          <LoadingState label="Loading image templates…" />
        ) : imageTemplates.length === 0 ? (
          <EmptyState message="No image templates found for this event." />
        ) : (
          imageTemplates.map((t) => (
            <TemplateRow
              key={t.id}
              title={t.name}
              subtitle={t.width && t.height ? `${t.width} × ${t.height} px` : undefined}
              preview={t.previewImage || undefined}
              tags={t.participantRole?.map((r) => ({ label: r.name }))}
              actionLabel="Select"
              onAction={() => {
                setSelectedTemplate(t)
                setStep('participants')
              }}
              disabled={false}
              busy={false}
            />
          ))
        )}
      </div>
    </>
  ) : (
    <>
      <Button
        variant="outline"
        size="sm"
        className="w-full"
        onClick={() => { setStep('template'); setSelectedTemplate(null) }}
      >
        <ChevronLeft className="mr-2 size-4" />
        Back to templates
        {selectedTemplate && ` (${selectedTemplate.name})`}
      </Button>

      {selectionMode && (
        <>
          <div className="space-y-3">
            <p className="text-sm font-medium">Participant roles</p>
            <div className="flex flex-wrap gap-2">
              {roles.map((role) => {
                const selected = selectedRoleIds.includes(role.id)
                return (
                  <button
                    key={String(role.id)}
                    type="button"
                    onClick={() => toggleRole(role.id)}
                    className={cn(
                      'rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                      selected
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-input bg-background text-muted-foreground hover:bg-accent',
                    )}
                  >
                    {role.name}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium">Participants</p>
              <button
                type="button"
                onClick={toggleAllParticipants}
                className="text-xs text-primary hover:underline"
              >
                {filteredParticipants.length > 0 &&
                filteredParticipants.every((p) => selectedParticipantIds.includes(String(p.id)))
                  ? 'Deselect all'
                  : 'Select all'}
              </button>
            </div>

            <div className="max-h-60 space-y-2 overflow-y-auto rounded-md border p-2">
              {filteredParticipants.length === 0 ? (
                <p className="py-4 text-center text-sm text-muted-foreground">
                  No participants match the selected roles.
                </p>
              ) : (
                filteredParticipants.map((p) => (
                  <label
                    key={p.id}
                    className="flex cursor-pointer items-center gap-2 rounded-md p-2 hover:bg-accent"
                  >
                    <Checkbox
                      checked={selectedParticipantIds.includes(String(p.id))}
                      onCheckedChange={() => toggleParticipant(String(p.id))}
                    />
                    <span className="text-sm">{p.name}</span>
                    {p.roleName && (
                      <Badge variant="secondary" className="ml-auto text-[10px]">
                        {p.roleName}
                      </Badge>
                    )}
                  </label>
                ))
              )}
            </div>
          </div>
        </>
      )}

      <div className="flex items-center justify-between pt-2">
        <span className="text-sm text-muted-foreground">
          {effectiveParticipantIds.length} participant{effectiveParticipantIds.length !== 1 ? 's' : ''} selected
        </span>
        <Button
          onClick={() => selectedTemplate && handleGenerateImage(selectedTemplate)}
          disabled={isBusy || effectiveParticipantIds.length === 0 || !selectedTemplate}
        >
          {isBusy ? <Loader2 className="size-4 animate-spin mr-2" /> : null}
          Generate
        </Button>
      </div>
    </>
  )}

  {imageProgress && busyTemplateId && (
    <ProgressBlock
      label={`Generating ${imageProgress.current} of ${imageProgress.total}`}
      current={imageProgress.current}
      total={imageProgress.total}
    />
  )}

  {result && <ResultBlock result={result} />}
</div>
```

- [ ] **Step 6: Update SheetDescription to match new step**

```tsx
<SheetDescription>
  {step === 'template'
    ? 'Select a design template.'
    : `${effectiveParticipantIds.length} participant${effectiveParticipantIds.length !== 1 ? 's' : ''} selected.`}
</SheetDescription>
```

- [ ] **Step 7: Remove unused `showSelection` references**

Search the file for any remaining `showSelection` references and remove them. There should be none after the above changes.

- [ ] **Step 8: Verify TypeScript compiles**

```bash
cd /Users/gunnarsaliev/Documents/projects/prevema && npx tsc --noEmit 2>&1 | grep GenerateWithPrevemaDrawer
```

Expected: no output (no errors in that file).

- [ ] **Step 9: Commit**

```bash
git add src/app/(frontend)/dash/participants/GenerateWithPrevemaDrawer.tsx
git commit -m "feat: template-first flow in create design drawer"
```

## Verification

1. Start dev server: `npm run dev`
2. Navigate to `/dash/events/{id}/participants`
3. Click "Create design" button (top-right of participants grid)
4. **Confirm Step 1:** Drawer opens showing template list with "Select" buttons — no participant list
5. Click "Select" on any template
6. **Confirm Step 2:** View transitions to participant selection with role-filter chips and checkboxes; "Back to templates (TemplateName)" button is visible
7. Select some participants, click "Generate"
8. **Confirm generation:** Progress bar appears, then result message, then file downloads
9. Click "Back to templates" — confirm it returns to template list with `selectedTemplate` cleared
