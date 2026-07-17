# Event Design Tool Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a simplified canvas-based design tool at `/dash/events/[id]/design-tool` that lets admins create and manage image designs scoped to a specific event, participant role, and/or partner type.

**Architecture:** Designs are stored in the existing `image-templates` Payload CMS collection with a new optional `event` relationship field. The page has two views — a list of designs for the event and an inline canvas editor — managed by a client component. The canvas editor is a fresh simplified version of the existing image-generator editor, keeping only: variables, save/export, template sizes, background, and layers.

**Tech Stack:** Next.js 15 (App Router), Payload CMS, React, TypeScript, Tailwind CSS, Shadcn/ui (Sheet, Button, Input, Select, Tabs, ScrollArea), Lucide icons

## Global Constraints

- All new files are TypeScript with strict types — no `any` unless the existing codebase already uses it in that file
- Client components must include `'use client'` directive at the top
- Server component `page.tsx` reads `params.id` as the event ID and passes it as a prop to client components
- Follow existing import alias: `@/` maps to `src/`
- Canvas editor uses the exact same `CanvasElement` and `Template` types from `@/components/canvas/types/canvas-element`
- API calls use `fetch` with `credentials: 'include'` (cookie auth)
- Shadcn components are imported from `@/components/ui/...`
- `PageHeader` is imported from `@/components/layout/page-header`
- No undo/redo, no alignment guides, no shape tools, no formatting toolbar

---

## File Map

| File | Action | Purpose |
|------|--------|---------|
| `src/collections/ImageTemplates/index.ts` | Modify | Add `event` relationship field |
| `src/app/api/load-image-templates/route.ts` | Modify | Add `event` query param filter |
| `src/app/api/custom/image-templates/route.ts` | Modify | Accept `event`, `participantRole`, `partnerType` in POST body |
| `src/app/api/participant-roles/route.ts` | Create | GET participant roles filtered by event |
| `src/app/api/partner-types/route.ts` | Create | GET partner types filtered by event |
| `src/app/(frontend)/dash/events/[id]/design-tool/page.tsx` | Create | Server component shell |
| `src/app/(frontend)/dash/events/[id]/design-tool/DesignToolClient.tsx` | Create | Client component owning list ↔ editor view state |
| `src/app/(frontend)/dash/events/[id]/design-tool/CreateDesignDrawer.tsx` | Create | Sheet drawer for new design form |
| `src/app/(frontend)/dash/events/[id]/design-tool/components/canvas-editor.tsx` | Create | Simplified 3-layer canvas editor |
| `src/app/(frontend)/dash/events/[id]/design-tool/components/layers-panel.tsx` | Create | Layers sidebar tab |
| `src/app/(frontend)/dash/events/[id]/design-tool/components/background-panel.tsx` | Create | Background sidebar tab |
| `src/app/(frontend)/dash/events/[id]/design-tool/components/variables-panel.tsx` | Create | Variables sidebar tab |
| `src/app/(frontend)/dash/events/[id]/design-tool/components/editor-topbar.tsx` | Create | Top bar with name, size, save, export |

---

## Task 1: Add `event` field to ImageTemplates collection and extend load-image-templates API

**Files:**
- Modify: `src/collections/ImageTemplates/index.ts`
- Modify: `src/app/api/load-image-templates/route.ts`
- Modify: `src/app/api/custom/image-templates/route.ts`

**Interfaces:**
- Produces: `GET /api/load-image-templates?event=<id>` filters by event; `POST /api/custom/image-templates` accepts `event`, `participantRole[]`, `partnerType[]`

- [ ] **Step 1: Add `event` field to ImageTemplates collection**

In `src/collections/ImageTemplates/index.ts`, after the `organization` field (line 190), add:

```typescript
    {
      name: 'event',
      type: 'relationship',
      relationTo: 'events',
      required: false,
      admin: {
        position: 'sidebar',
        description: 'Event this design belongs to',
      },
    },
```

- [ ] **Step 2: Add `event` filter to load-image-templates route**

In `src/app/api/load-image-templates/route.ts`, after the `const { searchParams }` destructure (line 37), add `event` param parsing and filtering. The existing `organizationFilter` pattern is the reference:

Add after `const partnerTypesParam = searchParams.get('partnerTypes')` (line 40):
```typescript
    const eventFilter = searchParams.get('event')
```

Add after the `if (organizationFilter)` block (after line 78), before the `participantRoleIds` filter:
```typescript
    if (eventFilter) {
      where.event = {
        equals: eventFilter,
      }
    }
```

Also add `event` to the `formattedTemplates` map (after `updatedAt: template.updatedAt` on line 143):
```typescript
      event:
        typeof template.event === 'object' && template.event !== null
          ? (template.event as any).id
          : template.event,
```

- [ ] **Step 3: Accept `event`, `participantRole`, `partnerType` in POST body**

In `src/app/api/custom/image-templates/route.ts`, update the `CreateTemplateRequest` interface (lines 7–18) to add:

```typescript
interface CreateTemplateRequest {
  name: string
  isPublic?: boolean
  isPremium?: boolean
  organization?: string
  event?: string
  participantRole?: string[]
  partnerType?: string[]
  width?: number
  height?: number
  backgroundImage?: string
  backgroundColor?: string
  elements?: CanvasElement[]
  previewImage?: string
}
```

In the destructure on line 64, add `event`, `participantRole`, `partnerType`:
```typescript
    const {
      name,
      isPublic,
      isPremium,
      organization,
      event,
      participantRole,
      partnerType,
      width = 800,
      height = 600,
      backgroundImage,
      backgroundColor,
      elements = [],
      previewImage,
    } = body
```

After `if (finalOrganization) { templateData.organization = finalOrganization }` (after line 113), add:
```typescript
    if (event) {
      templateData.event = event
    }
    if (participantRole && participantRole.length > 0) {
      templateData.participantRole = participantRole
    }
    if (partnerType && partnerType.length > 0) {
      templateData.partnerType = partnerType
    }
```

- [ ] **Step 4: Verify changes manually**

Start the dev server and make a test POST to `/api/custom/image-templates` with `{ "name": "Test", "width": 540, "height": 540, "event": "1" }` via browser DevTools. Confirm 201 response with `{ success: true, template: { id, name } }`.

- [ ] **Step 5: Commit**

```bash
git add src/collections/ImageTemplates/index.ts src/app/api/load-image-templates/route.ts src/app/api/custom/image-templates/route.ts
git commit -m "feat: add event relationship to image-templates and extend API"
```

---

## Task 2: Create participant-roles and partner-types API routes

**Files:**
- Create: `src/app/api/participant-roles/route.ts`
- Create: `src/app/api/partner-types/route.ts`

**Interfaces:**
- Produces: `GET /api/participant-roles?event=<id>` → `{ success: true, roles: Array<{ id: string|number, name: string }> }`
- Produces: `GET /api/partner-types?event=<id>` → `{ success: true, partnerTypes: Array<{ id: string|number, name: string }> }`

- [ ] **Step 1: Create participant-roles route**

Create `src/app/api/participant-roles/route.ts`:

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@/payload.config'

export async function GET(req: NextRequest) {
  try {
    const payload = await getPayload({ config })
    const { user } = await payload.auth({ headers: req.headers })

    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    const eventId = searchParams.get('event')

    const where: any = { isActive: { equals: true } }
    if (eventId) {
      where.event = { equals: eventId }
    }

    const result = await payload.find({
      collection: 'participant-roles',
      where,
      limit: 100,
      depth: 0,
    })

    const roles = result.docs.map((role) => ({
      id: role.id,
      name: role.name,
    }))

    return NextResponse.json({ success: true, roles })
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to load participant roles', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 },
    )
  }
}
```

- [ ] **Step 2: Create partner-types route**

Create `src/app/api/partner-types/route.ts`:

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@/payload.config'

export async function GET(req: NextRequest) {
  try {
    const payload = await getPayload({ config })
    const { user } = await payload.auth({ headers: req.headers })

    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    const eventId = searchParams.get('event')

    const where: any = { isActive: { equals: true } }
    if (eventId) {
      where.event = { equals: eventId }
    }

    const result = await payload.find({
      collection: 'partner-types',
      where,
      limit: 100,
      depth: 0,
    })

    const partnerTypes = result.docs.map((pt) => ({
      id: pt.id,
      name: pt.name,
    }))

    return NextResponse.json({ success: true, partnerTypes })
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to load partner types', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 },
    )
  }
}
```

- [ ] **Step 3: Verify routes**

In the browser (logged in), visit `/api/participant-roles?event=1` and `/api/partner-types?event=1`. Both should return `{ success: true, roles/partnerTypes: [...] }` with a 200. A missing event param should still return all active records.

- [ ] **Step 4: Commit**

```bash
git add src/app/api/participant-roles/route.ts src/app/api/partner-types/route.ts
git commit -m "feat: add participant-roles and partner-types API routes with event filter"
```

---

## Task 3: Create the canvas editor component

**Files:**
- Create: `src/app/(frontend)/dash/events/[id]/design-tool/components/canvas-editor.tsx`

**Interfaces:**
- Consumes: `Template` and `CanvasElement` from `@/components/canvas/types/canvas-element`
- Produces:
```typescript
interface DesignCanvasEditorProps {
  selectedTemplate: Template
  elements: CanvasElement[]
  selectedElementId: string | null
  onElementSelect: (id: string | null) => void
  onElementUpdate: (id: string, updates: Partial<CanvasElement>) => void
  onElementDragEnd: (id: string, updates: Partial<CanvasElement>) => void
  onMoveToFront: (id: string) => void
  onMoveToBack: (id: string) => void
  onMoveForward: (id: string) => void
  onMoveBackward: (id: string) => void
  onToggleVisibility: (id: string) => void
  onDeleteElement: (id: string) => void
  canvasRef: React.RefObject<HTMLCanvasElement | null>
}
```

- [ ] **Step 1: Copy the canvas-editor source**

Copy the full contents of `src/app/(frontend)/dash/image-generator/components/canvas-editor.tsx` into `src/app/(frontend)/dash/events/[id]/design-tool/components/canvas-editor.tsx`.

- [ ] **Step 2: Update imports to fix relative paths**

The original imports `useDebounce` and `AlignmentState` from relative `../hooks/` and `../utils/` paths. In the new file, these need to be resolved differently. Replace the two problematic import lines:

Replace:
```typescript
import { useDebounce } from '../hooks/use-debounce'
import type { AlignmentState } from '../utils/alignment-guides'
```

With inline implementations to avoid the dependency:

```typescript
// Inline debounce hook (no external dependency needed)
function useDebounce<T extends (...args: any[]) => any>(
  fn: T,
  delay: number,
): [T, () => void] {
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null)
  const debouncedFn = React.useCallback(
    ((...args: Parameters<T>) => {
      if (timerRef.current) clearTimeout(timerRef.current)
      timerRef.current = setTimeout(() => fn(...args), delay)
    }) as T,
    [fn, delay],
  )
  const cancel = React.useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current)
  }, [])
  return [debouncedFn, cancel]
}

type AlignmentState = { showVertical: boolean; showHorizontal: boolean }
```

- [ ] **Step 3: Add `canvasRef` prop and wire it to the background canvas**

The component needs to expose one canvas ref for the export feature. Add `canvasRef` to the interface and props destructure, then at the end of the component's JSX where `backgroundCanvasRef` is assigned, also assign it. Specifically:

Update the interface to add:
```typescript
  canvasRef: React.RefObject<HTMLCanvasElement | null>
```

In the `useEffect` that sets up the background canvas (after it's created), also set the forwarded ref:
```typescript
  useEffect(() => {
    if (canvasRef) {
      ;(canvasRef as React.MutableRefObject<HTMLCanvasElement | null>).current =
        backgroundCanvasRef.current
    }
  }, [canvasRef])
```

- [ ] **Step 4: Remove alignment guide calls**

The alignment guide system is lazy-loaded and used in `updateAlignmentGuides`. Since we're removing it:

Find the `updateAlignmentGuides` function call sites inside `handleMouseMove` and remove them (they are wrapped in `async` calls referencing `alignmentUtilsRef`). Remove the `alignmentUtilsRef` ref declaration. Keep `alignmentGuides` state but remove the code that sets it during drag. The interaction layer draw that uses `alignmentGuides` can remain — it will simply always be `{ showVertical: false, showHorizontal: false }`.

- [ ] **Step 5: Remove `onReset` prop**

The original has an `onReset` callback that clears everything. This tool doesn't need it. Remove `onReset` from the interface, from the destructure, and from the JSX context menu if present.

- [ ] **Step 6: Verify the component compiles**

```bash
cd /Users/gunnarsaliev/Documents/projects/prevema && npx tsc --noEmit 2>&1 | grep "design-tool" | head -20
```

Expected: no errors from the design-tool directory.

- [ ] **Step 7: Commit**

```bash
git add "src/app/(frontend)/dash/events/[id]/design-tool/components/canvas-editor.tsx"
git commit -m "feat: add simplified canvas editor component for event design tool"
```

---

## Task 4: Create layers, background, and variables panel components

**Files:**
- Create: `src/app/(frontend)/dash/events/[id]/design-tool/components/layers-panel.tsx`
- Create: `src/app/(frontend)/dash/events/[id]/design-tool/components/background-panel.tsx`
- Create: `src/app/(frontend)/dash/events/[id]/design-tool/components/variables-panel.tsx`

**Interfaces:**
- `LayersPanel` consumes same props as original (see Task 3 interface) — identical component
- `BackgroundPanel`:
```typescript
interface BackgroundPanelProps {
  backgroundValue: string  // hex, gradient string, or image URL
  onBackgroundChange: (value: string) => void
  onBackgroundImageUpload: (file: File) => void
}
```
- `VariablesPanel`:
```typescript
interface VariablesPanelProps {
  onAddTextVariable: (variableType: string, variableName: string) => void
  onAddImageVariable: (variableType: string, variableName: string) => void
}
```

- [ ] **Step 1: Create layers-panel.tsx**

Copy `src/app/(frontend)/dash/image-generator/components/panels/layers-panel.tsx` verbatim to `src/app/(frontend)/dash/events/[id]/design-tool/components/layers-panel.tsx`. The only change needed is fixing the import path for `CanvasElement` — it already uses `@/components/canvas/types/canvas-element` which is correct.

- [ ] **Step 2: Create background-panel.tsx**

Create `src/app/(frontend)/dash/events/[id]/design-tool/components/background-panel.tsx`:

```typescript
'use client'

import { useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { Image as ImageIcon } from 'lucide-react'

interface BackgroundPanelProps {
  backgroundValue: string
  onBackgroundChange: (value: string) => void
  onBackgroundImageUpload: (file: File) => void
}

const GRADIENTS = [
  { name: 'White', colors: ['#FFFFFF', '#FFFFFF'] },
  { name: 'Dark to Light', colors: ['#2C3E50', '#BDC3C7'] },
  { name: 'Orange Gradient', colors: ['#F4A261', '#E76F51'] },
  { name: 'Purple Mix', colors: ['#A855F7', '#EC4899'] },
  { name: 'Blue Purple', colors: ['#6366F1', '#A855F7'] },
  { name: 'Teal Blue', colors: ['#0D9488', '#06B6D4'] },
  { name: 'Green Teal', colors: ['#10B981', '#0D9488'] },
]

const SOLID_COLORS = [
  '#FFFFFF', '#2D3436', '#636E72', '#FF6B6B',
  '#4ECDC4', '#45B7D1', '#96CEB4', '#74B9FF',
  '#A29BFE', '#FD79A8', '#FDCB6E', '#6C5CE7',
]

export default function BackgroundPanel({
  backgroundValue,
  onBackgroundChange,
  onBackgroundImageUpload,
}: BackgroundPanelProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)

  const selectedColor = backgroundValue.startsWith('#') ? backgroundValue : '#ffffff'

  return (
    <div className="space-y-4 mt-2">
      <div className="space-y-1">
        <h3 className="text-sm font-semibold text-foreground">Background</h3>
        <p className="text-xs text-muted-foreground">Choose a color or upload an image</p>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) onBackgroundImageUpload(file)
          e.target.value = ''
        }}
      />

      <Button
        variant="outline"
        className="w-full justify-start gap-2 h-10"
        onClick={() => fileInputRef.current?.click()}
      >
        <ImageIcon className="w-4 h-4" />
        <span>Upload Background Image</span>
      </Button>

      <Separator />

      <div>
        <p className="text-xs text-muted-foreground mb-3 font-medium">Gradients</p>
        <div className="grid grid-cols-7 gap-2">
          {GRADIENTS.map((g, idx) => (
            <button
              key={idx}
              className="w-full aspect-square rounded-full border-2 border-border hover:border-primary transition-all hover:scale-110"
              style={{ background: `linear-gradient(135deg, ${g.colors.join(', ')})` }}
              onClick={() => onBackgroundChange(`linear-gradient(135deg, ${g.colors.join(', ')})`)}
              title={g.name}
            />
          ))}
        </div>
      </div>

      <Separator />

      <div>
        <p className="text-xs text-muted-foreground mb-2 font-medium">Solid Colors</p>
        <div className="grid grid-cols-6 gap-2">
          {SOLID_COLORS.map((color, idx) => (
            <button
              key={idx}
              className={`w-full aspect-square rounded-lg border-2 transition-all hover:scale-110 ${
                selectedColor === color
                  ? 'border-primary ring-2 ring-primary/20'
                  : 'border-border hover:border-primary/50'
              }`}
              style={{ backgroundColor: color }}
              onClick={() => onBackgroundChange(color)}
              title={color}
            />
          ))}
        </div>
      </div>

      <Separator />

      <div>
        <p className="text-xs text-muted-foreground mb-2 font-medium">Custom Color</p>
        <div className="flex items-center gap-2">
          <input
            type="color"
            value={selectedColor}
            onChange={(e) => onBackgroundChange(e.target.value)}
            className="w-12 h-12 rounded-lg cursor-pointer border border-border"
          />
          <input
            type="text"
            value={selectedColor}
            onChange={(e) => {
              if (/^#[0-9A-Fa-f]{0,6}$/.test(e.target.value)) {
                onBackgroundChange(e.target.value)
              }
            }}
            className="flex-1 px-3 py-2 text-sm border border-border rounded-md bg-background"
            placeholder="#000000"
          />
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Create variables-panel.tsx**

Create `src/app/(frontend)/dash/events/[id]/design-tool/components/variables-panel.tsx`:

```typescript
'use client'

import { Button } from '@/components/ui/button'
import { Type, Image as ImageIcon } from 'lucide-react'
import { TEXT_VARIABLES, IMAGE_VARIABLES } from '@/components/canvas/types/canvas-element'

interface VariablesPanelProps {
  onAddTextVariable: (variableType: string, variableName: string) => void
  onAddImageVariable: (variableType: string, variableName: string) => void
}

export default function VariablesPanel({
  onAddTextVariable,
  onAddImageVariable,
}: VariablesPanelProps) {
  return (
    <div className="space-y-4 mt-2">
      <div className="space-y-1">
        <h3 className="text-sm font-semibold text-foreground">Variables</h3>
        <p className="text-xs text-muted-foreground">Click to add dynamic placeholders to the canvas</p>
      </div>

      <div>
        <p className="text-xs text-muted-foreground mb-2 font-medium flex items-center gap-1">
          <Type className="w-3 h-3" /> Text Variables
        </p>
        <div className="space-y-1">
          {TEXT_VARIABLES.map((variable) => (
            <Button
              key={variable.id}
              variant="outline"
              size="sm"
              className="w-full justify-start text-xs h-8 font-mono"
              onClick={() => onAddTextVariable(variable.id, variable.displayName)}
            >
              {variable.displayName}
            </Button>
          ))}
        </div>
      </div>

      <div>
        <p className="text-xs text-muted-foreground mb-2 font-medium flex items-center gap-1">
          <ImageIcon className="w-3 h-3" /> Image Variables
        </p>
        <div className="space-y-1">
          {IMAGE_VARIABLES.map((variable) => (
            <Button
              key={variable.id}
              variant="outline"
              size="sm"
              className="w-full justify-start text-xs h-8 font-mono"
              onClick={() => onAddImageVariable(variable.id, variable.displayName)}
            >
              {variable.displayName}
            </Button>
          ))}
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 4: Verify compilation**

```bash
cd /Users/gunnarsaliev/Documents/projects/prevema && npx tsc --noEmit 2>&1 | grep "design-tool" | head -20
```

Expected: no errors from these new files.

- [ ] **Step 5: Commit**

```bash
git add "src/app/(frontend)/dash/events/[id]/design-tool/components/"
git commit -m "feat: add layers, background, and variables panel components"
```

---

## Task 5: Create editor top bar component

**Files:**
- Create: `src/app/(frontend)/dash/events/[id]/design-tool/components/editor-topbar.tsx`

**Interfaces:**
- Consumes from Task 3: `Template` from `@/components/canvas/types/canvas-element`
- Produces:
```typescript
interface EditorTopbarProps {
  templateName: string
  selectedTemplate: Template
  isSaving: boolean
  onNameChange: (name: string) => void
  onTemplateChange: (template: Template) => void
  onSave: () => void
  onExport: () => void
  onBack: () => void
}
```

- [ ] **Step 1: Create editor-topbar.tsx**

Create `src/app/(frontend)/dash/events/[id]/design-tool/components/editor-topbar.tsx`:

```typescript
'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Save, Download, ChevronLeft, Loader2 } from 'lucide-react'
import type { Template } from '@/components/canvas/types/canvas-element'

interface EditorTopbarProps {
  templateName: string
  selectedTemplate: Template
  isSaving: boolean
  onNameChange: (name: string) => void
  onTemplateChange: (template: Template) => void
  onSave: () => void
  onExport: () => void
  onBack: () => void
}

const PRESET_TEMPLATES: Template[] = [
  { id: 'social-media-square', name: '1:1 Social media image', backgroundImage: '#ffffff', width: 540, height: 540 },
  { id: 'story-16-9', name: '16:9 - Story image', backgroundImage: '#ffffff', width: 960, height: 540 },
  { id: 'social-publication-9-16', name: '9:16 - Social media publication', backgroundImage: '#ffffff', width: 540, height: 960 },
]

export default function EditorTopbar({
  templateName,
  selectedTemplate,
  isSaving,
  onNameChange,
  onTemplateChange,
  onSave,
  onExport,
  onBack,
}: EditorTopbarProps) {
  const [showCustom, setShowCustom] = useState(false)
  const [customWidth, setCustomWidth] = useState(String(selectedTemplate.width))
  const [customHeight, setCustomHeight] = useState(String(selectedTemplate.height))

  const handleSizeChange = (value: string) => {
    if (value === 'custom') {
      setShowCustom(true)
      return
    }
    setShowCustom(false)
    const preset = PRESET_TEMPLATES.find((t) => t.id === value)
    if (preset) {
      onTemplateChange({ ...preset, backgroundImage: selectedTemplate.backgroundImage })
    }
  }

  const handleCustomApply = () => {
    const w = parseInt(customWidth, 10)
    const h = parseInt(customHeight, 10)
    if (w > 0 && h > 0) {
      onTemplateChange({
        id: 'custom',
        name: 'Custom',
        backgroundImage: selectedTemplate.backgroundImage,
        width: w,
        height: h,
      })
    }
  }

  const currentPresetId = PRESET_TEMPLATES.find(
    (t) => t.width === selectedTemplate.width && t.height === selectedTemplate.height,
  )?.id ?? 'custom'

  return (
    <div className="flex items-center gap-3 px-4 py-2 border-b bg-background">
      <Button variant="ghost" size="sm" onClick={onBack} className="gap-1">
        <ChevronLeft className="w-4 h-4" />
        Back
      </Button>

      <div className="w-px h-6 bg-border" />

      <Input
        value={templateName}
        onChange={(e) => onNameChange(e.target.value)}
        className="h-8 w-48 text-sm"
        placeholder="Design name"
      />

      <Select value={showCustom ? 'custom' : currentPresetId} onValueChange={handleSizeChange}>
        <SelectTrigger className="h-8 w-52 text-sm">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {PRESET_TEMPLATES.map((t) => (
            <SelectItem key={t.id} value={t.id}>
              {t.name} ({t.width}×{t.height})
            </SelectItem>
          ))}
          <SelectItem value="custom">Custom size</SelectItem>
        </SelectContent>
      </Select>

      {showCustom && (
        <div className="flex items-center gap-1">
          <Input
            type="number"
            value={customWidth}
            onChange={(e) => setCustomWidth(e.target.value)}
            className="h-8 w-20 text-sm"
            placeholder="W"
            min={100}
            max={2000}
          />
          <span className="text-muted-foreground text-sm">×</span>
          <Input
            type="number"
            value={customHeight}
            onChange={(e) => setCustomHeight(e.target.value)}
            className="h-8 w-20 text-sm"
            placeholder="H"
            min={100}
            max={2000}
          />
          <Button size="sm" variant="outline" className="h-8" onClick={handleCustomApply}>
            Apply
          </Button>
        </div>
      )}

      <div className="ml-auto flex items-center gap-2">
        <Button size="sm" variant="outline" onClick={onExport} className="gap-1.5 h-8">
          <Download className="w-3.5 h-3.5" />
          Export
        </Button>
        <Button size="sm" onClick={onSave} disabled={isSaving} className="gap-1.5 h-8">
          {isSaving ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Save className="w-3.5 h-3.5" />
          )}
          Save
        </Button>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Compile check**

```bash
cd /Users/gunnarsaliev/Documents/projects/prevema && npx tsc --noEmit 2>&1 | grep "editor-topbar" | head -10
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add "src/app/(frontend)/dash/events/[id]/design-tool/components/editor-topbar.tsx"
git commit -m "feat: add editor top bar with name, size selector, save and export"
```

---

## Task 6: Create CreateDesignDrawer component

**Files:**
- Create: `src/app/(frontend)/dash/events/[id]/design-tool/CreateDesignDrawer.tsx`

**Interfaces:**
- Consumes: participant-roles API (`{ success, roles: Array<{ id, name }> }`) and partner-types API (`{ success, partnerTypes: Array<{ id, name }> }`)
- Produces:
```typescript
interface CreateDesignDrawerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  eventId: string
  onCreated: (template: { id: string; name: string; width: number; height: number }) => void
}
```

- [ ] **Step 1: Create CreateDesignDrawer.tsx**

Create `src/app/(frontend)/dash/events/[id]/design-tool/CreateDesignDrawer.tsx`:

```typescript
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
  { id: 'social-publication-9-16', label: '9:16 - Social media publication', width: 540, height: 960 },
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
    fetch(`/api/participant-roles?event=${eventId}`, { credentials: 'include' })
      .then((r) => r.json())
      .then((data) => { if (data.success) setRoles(data.roles) })
      .catch(() => {})

    fetch(`/api/partner-types?event=${eventId}`, { credentials: 'include' })
      .then((r) => r.json())
      .then((data) => { if (data.success) setPartnerTypes(data.partnerTypes) })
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
      // Reset form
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
              <Select value={participantRoleId} onValueChange={setParticipantRoleId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a role..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">None</SelectItem>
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
              <Select value={partnerTypeId} onValueChange={setPartnerTypeId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a type..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">None</SelectItem>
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
```

- [ ] **Step 2: Compile check**

```bash
cd /Users/gunnarsaliev/Documents/projects/prevema && npx tsc --noEmit 2>&1 | grep "CreateDesignDrawer" | head -10
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add "src/app/(frontend)/dash/events/[id]/design-tool/CreateDesignDrawer.tsx"
git commit -m "feat: add CreateDesignDrawer with role/partner-type selection"
```

---

## Task 7: Create DesignToolClient — the main client component

**Files:**
- Create: `src/app/(frontend)/dash/events/[id]/design-tool/DesignToolClient.tsx`

**Interfaces:**
- Consumes:
  - `DesignCanvasEditorProps` from `./components/canvas-editor`
  - `LayersPanel` from `./components/layers-panel`
  - `BackgroundPanel` from `./components/background-panel`
  - `VariablesPanel` from `./components/variables-panel`
  - `EditorTopbar` from `./components/editor-topbar`
  - `CreateDesignDrawer` from `./CreateDesignDrawer`
  - `Template`, `CanvasElement`, `IMAGE_VARIABLES`, `TEXT_VARIABLES` from `@/components/canvas/types/canvas-element`
  - `restoreTemplateElements`, `LoadedTemplate` from `src/app/(frontend)/dash/image-generator/utils/template-restoration`
- Produces:
```typescript
interface DesignToolClientProps {
  eventId: string
}
```

- [ ] **Step 1: Create DesignToolClient.tsx**

Create `src/app/(frontend)/dash/events/[id]/design-tool/DesignToolClient.tsx`:

```typescript
'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { PageHeader } from '@/components/layout/page-header'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Plus, Variable, Paintbrush, Layers, Image as ImageIcon, Calendar } from 'lucide-react'
import type { Template, CanvasElement } from '@/components/canvas/types/canvas-element'
import { restoreTemplateElements } from '@/app/(frontend)/dash/image-generator/utils/template-restoration'
import CanvasEditor from './components/canvas-editor'
import LayersPanel from './components/layers-panel'
import BackgroundPanel from './components/background-panel'
import VariablesPanel from './components/variables-panel'
import EditorTopbar from './components/editor-topbar'
import CreateDesignDrawer from './CreateDesignDrawer'

interface DesignCard {
  id: string
  name: string
  width: number
  height: number
  previewImage?: string
  updatedAt: string
  backgroundColor?: string
  backgroundImage?: string
  elements: unknown
}

interface DesignToolClientProps {
  eventId: string
}

const DEFAULT_TEMPLATE: Template = {
  id: 'social-media-square',
  name: '1:1 Social media image',
  backgroundImage: '#ffffff',
  width: 540,
  height: 540,
}

export default function DesignToolClient({ eventId }: DesignToolClientProps) {
  // List view state
  const [designs, setDesigns] = useState<DesignCard[]>([])
  const [isLoadingList, setIsLoadingList] = useState(true)
  const [drawerOpen, setDrawerOpen] = useState(false)

  // Editor view state
  const [editingDesign, setEditingDesign] = useState<{ id: string } | null>(null)
  const [templateName, setTemplateName] = useState('')
  const [selectedTemplate, setSelectedTemplate] = useState<Template>(DEFAULT_TEMPLATE)
  const [elements, setElements] = useState<CanvasElement[]>([])
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  const fetchDesigns = useCallback(async () => {
    setIsLoadingList(true)
    try {
      const res = await fetch(`/api/load-image-templates?event=${eventId}`, {
        credentials: 'include',
      })
      const data = await res.json()
      if (data.success) {
        setDesigns(
          data.templates.map((t: any) => ({
            id: String(t.id),
            name: t.name,
            width: t.width,
            height: t.height,
            previewImage: t.previewImage,
            updatedAt: t.updatedAt,
            backgroundColor: t.backgroundColor,
            backgroundImage: t.backgroundImage,
            elements: t.elements,
          })),
        )
      }
    } catch {
      // silently fail — list stays empty
    } finally {
      setIsLoadingList(false)
    }
  }, [eventId])

  useEffect(() => {
    fetchDesigns()
  }, [fetchDesigns])

  const openEditor = useCallback(async (design: DesignCard) => {
    const bgValue =
      design.backgroundImage && !design.backgroundImage.startsWith('#')
        ? design.backgroundImage
        : design.backgroundColor || '#ffffff'

    const restoredTemplate: Template = {
      id: design.id,
      name: design.name,
      backgroundImage: bgValue,
      width: design.width,
      height: design.height,
    }

    const { elements: restoredElements } = await restoreTemplateElements(design.elements)
    setSelectedTemplate(restoredTemplate)
    setElements(restoredElements)
    setTemplateName(design.name)
    setSelectedElementId(null)
    setEditingDesign({ id: design.id })
  }, [])

  const handleCreated = useCallback(
    (template: { id: string; name: string; width: number; height: number }) => {
      setDrawerOpen(false)
      const newDesign: DesignCard = {
        id: template.id,
        name: template.name,
        width: template.width,
        height: template.height,
        updatedAt: new Date().toISOString(),
        elements: [],
        backgroundColor: '#ffffff',
      }
      openEditor(newDesign)
    },
    [openEditor],
  )

  const handleBack = () => {
    setEditingDesign(null)
    fetchDesigns()
  }

  // Element operations
  const updateElement = (id: string, updates: Partial<CanvasElement>) => {
    setElements((prev) => prev.map((el) => (el.id === id ? { ...el, ...updates } : el)))
  }

  const handleElementDragEnd = (id: string, updates: Partial<CanvasElement>) => {
    setElements((prev) => prev.map((el) => (el.id === id ? { ...el, ...updates } : el)))
  }

  const moveToFront = (id: string) => {
    setElements((prev) => {
      const idx = prev.findIndex((el) => el.id === id)
      if (idx === -1) return prev
      const next = [...prev]
      const [el] = next.splice(idx, 1)
      next.push(el)
      return next
    })
  }

  const moveToBack = (id: string) => {
    setElements((prev) => {
      const idx = prev.findIndex((el) => el.id === id)
      if (idx === -1) return prev
      const next = [...prev]
      const [el] = next.splice(idx, 1)
      next.unshift(el)
      return next
    })
  }

  const moveForward = (id: string) => {
    setElements((prev) => {
      const idx = prev.findIndex((el) => el.id === id)
      if (idx === -1 || idx === prev.length - 1) return prev
      const next = [...prev]
      ;[next[idx], next[idx + 1]] = [next[idx + 1], next[idx]]
      return next
    })
  }

  const moveBackward = (id: string) => {
    setElements((prev) => {
      const idx = prev.findIndex((el) => el.id === id)
      if (idx === -1 || idx === 0) return prev
      const next = [...prev]
      ;[next[idx - 1], next[idx]] = [next[idx], next[idx - 1]]
      return next
    })
  }

  const toggleVisibility = (id: string) => {
    setElements((prev) =>
      prev.map((el) => (el.id === id ? { ...el, visible: el.visible === false ? true : false } : el)),
    )
  }

  const deleteElement = (id: string) => {
    setElements((prev) => prev.filter((el) => el.id !== id))
    if (selectedElementId === id) setSelectedElementId(null)
  }

  const addTextVariable = (variableType: string, variableName: string) => {
    const newEl: CanvasElement = {
      id: `text-variable-${Date.now()}`,
      type: 'text-variable',
      x: 100,
      y: 100,
      width: 200,
      height: 40,
      fontSize: 16,
      fontFamily: 'Arial',
      fontWeight: 'normal',
      fontStyle: 'normal',
      fill: '#000000',
      draggable: true,
      visible: true,
      rotation: 0,
      variableType,
      variableName,
    }
    setElements((prev) => [...prev, newEl])
  }

  const addImageVariable = (variableType: string, variableName: string) => {
    const newEl: CanvasElement = {
      id: `image-variable-${Date.now()}`,
      type: 'image-variable',
      x: 50,
      y: 50,
      width: 150,
      height: 100,
      draggable: true,
      visible: true,
      rotation: 0,
      variableType,
      variableName,
      aspectRatio: 1.5,
    }
    setElements((prev) => [...prev, newEl])
  }

  const handleBackgroundImageUpload = (file: File) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string
      // Upload to media API then use the URL, or use data URL directly for display
      setSelectedTemplate((prev) => ({ ...prev, backgroundImage: dataUrl }))
    }
    reader.readAsDataURL(file)
  }

  const handleSave = async () => {
    if (!editingDesign) return
    setIsSaving(true)

    // Capture preview from canvas
    let previewDataUrl: string | undefined
    try {
      const canvas = canvasRef.current
      if (canvas) {
        previewDataUrl = canvas.toDataURL('image/jpeg', 0.7)
      }
    } catch {
      // preview capture failed — save anyway
    }

    // Serialise elements (strip HTMLImageElement — not serialisable)
    const serialisedElements = elements.map(({ image: _image, ...rest }) => rest)

    const body: Record<string, unknown> = {
      name: templateName,
      width: selectedTemplate.width,
      height: selectedTemplate.height,
      elements: serialisedElements,
    }

    const bg = selectedTemplate.backgroundImage
    if (bg.startsWith('#') || bg.startsWith('linear-gradient')) {
      body.backgroundColor = bg
    } else if (bg.startsWith('data:') || bg.startsWith('http')) {
      body.backgroundImage = bg
    }

    if (previewDataUrl) body.previewImage = previewDataUrl

    try {
      await fetch(`/api/custom/image-templates/${editingDesign.id}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
    } catch {
      // silently fail
    } finally {
      setIsSaving(false)
    }
  }

  const handleExport = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const url = canvas.toDataURL('image/png')
    const a = document.createElement('a')
    a.href = url
    a.download = `${templateName || 'design'}.png`
    a.click()
  }

  const handleTemplateChange = (newTemplate: Template) => {
    setSelectedTemplate((prev) => ({ ...newTemplate, backgroundImage: prev.backgroundImage }))
  }

  // ——— RENDER ———

  if (editingDesign) {
    return (
      <div className="flex flex-col h-screen">
        <EditorTopbar
          templateName={templateName}
          selectedTemplate={selectedTemplate}
          isSaving={isSaving}
          onNameChange={setTemplateName}
          onTemplateChange={handleTemplateChange}
          onSave={handleSave}
          onExport={handleExport}
          onBack={handleBack}
        />

        <div className="flex flex-1 overflow-hidden">
          {/* Left sidebar */}
          <div className="w-64 border-r bg-background flex flex-col">
            <Tabs defaultValue="variables" className="flex flex-col h-full">
              <TabsList className="grid grid-cols-3 m-2">
                <TabsTrigger value="variables" className="px-2">
                  <Variable className="w-4 h-4" />
                </TabsTrigger>
                <TabsTrigger value="background" className="px-2">
                  <Paintbrush className="w-4 h-4" />
                </TabsTrigger>
                <TabsTrigger value="layers" className="px-2">
                  <Layers className="w-4 h-4" />
                </TabsTrigger>
              </TabsList>

              <ScrollArea className="flex-1 px-3 pb-3">
                <TabsContent value="variables" className="mt-0">
                  <VariablesPanel
                    onAddTextVariable={addTextVariable}
                    onAddImageVariable={addImageVariable}
                  />
                </TabsContent>
                <TabsContent value="background" className="mt-0">
                  <BackgroundPanel
                    backgroundValue={selectedTemplate.backgroundImage}
                    onBackgroundChange={(value) =>
                      setSelectedTemplate((prev) => ({ ...prev, backgroundImage: value }))
                    }
                    onBackgroundImageUpload={handleBackgroundImageUpload}
                  />
                </TabsContent>
                <TabsContent value="layers" className="mt-0">
                  <LayersPanel
                    elements={elements}
                    selectedElementId={selectedElementId}
                    onElementSelect={setSelectedElementId}
                    onMoveToFront={moveToFront}
                    onMoveToBack={moveToBack}
                    onMoveForward={moveForward}
                    onMoveBackward={moveBackward}
                    onToggleVisibility={toggleVisibility}
                    onDeleteElement={deleteElement}
                  />
                </TabsContent>
              </ScrollArea>
            </Tabs>
          </div>

          {/* Canvas area */}
          <div className="flex-1 overflow-auto bg-muted/30 flex items-center justify-center p-8">
            <CanvasEditor
              selectedTemplate={selectedTemplate}
              elements={elements}
              selectedElementId={selectedElementId}
              onElementSelect={setSelectedElementId}
              onElementUpdate={updateElement}
              onElementDragEnd={handleElementDragEnd}
              onMoveToFront={moveToFront}
              onMoveToBack={moveToBack}
              onMoveForward={moveForward}
              onMoveBackward={moveBackward}
              onToggleVisibility={toggleVisibility}
              onDeleteElement={deleteElement}
              canvasRef={canvasRef}
            />
          </div>
        </div>
      </div>
    )
  }

  // List view
  return (
    <div className="container mx-auto px-6 py-6 space-y-6">
      <PageHeader
        title="Design Tool"
        description="Create and manage designs for this event"
        tooltip="Designs are image templates linked to this event"
        button={
          <span onClick={() => setDrawerOpen(true)} className="flex items-center gap-1 cursor-pointer">
            <Plus className="w-4 h-4" /> New Design
          </span>
        }
      />

      {isLoadingList ? (
        <div className="py-12 text-center text-muted-foreground text-sm">Loading designs…</div>
      ) : designs.length === 0 ? (
        <div className="py-16 text-center space-y-3">
          <div className="w-14 h-14 mx-auto rounded-full bg-muted flex items-center justify-center">
            <Calendar className="w-7 h-7 text-muted-foreground/50" />
          </div>
          <p className="text-muted-foreground">No designs yet — create your first one</p>
          <Button onClick={() => setDrawerOpen(true)}>
            <Plus className="w-4 h-4 mr-1" /> New Design
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {designs.map((design) => (
            <button
              key={design.id}
              onClick={() => openEditor(design)}
              className="group text-left rounded-lg border bg-card overflow-hidden hover:border-primary hover:shadow-md transition-all"
            >
              <div className="aspect-video bg-muted flex items-center justify-center overflow-hidden">
                {design.previewImage ? (
                  <img
                    src={design.previewImage}
                    alt={design.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <ImageIcon className="w-8 h-8 text-muted-foreground/40" />
                )}
              </div>
              <div className="p-3 space-y-0.5">
                <p className="text-sm font-medium truncate group-hover:text-primary transition-colors">
                  {design.name}
                </p>
                <p className="text-xs text-muted-foreground">
                  {design.width}×{design.height}
                </p>
                <p className="text-xs text-muted-foreground">
                  {new Date(design.updatedAt).toLocaleDateString()}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}

      <CreateDesignDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        eventId={eventId}
        onCreated={handleCreated}
      />
    </div>
  )
}
```

- [ ] **Step 2: Compile check**

```bash
cd /Users/gunnarsaliev/Documents/projects/prevema && npx tsc --noEmit 2>&1 | grep "DesignToolClient\|design-tool" | head -20
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add "src/app/(frontend)/dash/events/[id]/design-tool/DesignToolClient.tsx"
git commit -m "feat: add DesignToolClient with list and editor views"
```

---

## Task 8: Create page.tsx server component and verify end-to-end

**Files:**
- Create: `src/app/(frontend)/dash/events/[id]/design-tool/page.tsx`

**Interfaces:**
- Consumes: Next.js page params `{ params: Promise<{ id: string }> }` (Next.js 15 async params)
- Produces: Server-rendered shell that passes `eventId` to `DesignToolClient`

- [ ] **Step 1: Create page.tsx**

Create `src/app/(frontend)/dash/events/[id]/design-tool/page.tsx`:

```typescript
import { getPayload } from 'payload'
import { redirect } from 'next/navigation'
import config from '@/payload.config'
import { headers } from 'next/headers'
import DesignToolClient from './DesignToolClient'

interface DesignToolPageProps {
  params: Promise<{ id: string }>
}

export default async function DesignToolPage({ params }: DesignToolPageProps) {
  const { id: eventId } = await params

  const payload = await getPayload({ config })
  const headersList = await headers()
  const { user } = await payload.auth({ headers: headersList })

  if (!user) {
    redirect('/admin/login')
  }

  return <DesignToolClient eventId={eventId} />
}
```

- [ ] **Step 2: Compile check — full project**

```bash
cd /Users/gunnarsaliev/Documents/projects/prevema && npx tsc --noEmit 2>&1 | head -40
```

Expected: zero errors (or only pre-existing errors not in files you created).

- [ ] **Step 3: Start dev server and test the golden path**

```bash
npm run dev
```

Navigate to `/dash/events/<any-event-id>/design-tool`.

Verify:
1. List view loads with "No designs yet" empty state or existing event designs
2. Clicking "New Design" opens the Sheet drawer
3. The drawer fetches participant roles and partner types for the event
4. Filling in a name and clicking "Create Design" creates the template and opens the editor
5. The editor shows the left sidebar with Variables / Background / Layers tabs
6. Clicking a variable button (e.g. `{{NAME}}`) adds a text-variable element to the canvas
7. Clicking the Background tab allows changing background color
8. The Layers tab shows the added element with visibility/move controls
9. The top bar shows the design name, size selector, Save, and Export buttons
10. Clicking Save sends a PATCH request (check Network tab — should return 200)
11. Clicking Export downloads a PNG file
12. Clicking Back returns to the list view, which now shows the new design card

- [ ] **Step 4: Commit**

```bash
git add "src/app/(frontend)/dash/events/[id]/design-tool/page.tsx"
git commit -m "feat: add event design tool page — complete simplified canvas editor"
```

---

## Self-Review

**Spec coverage check:**

| Spec requirement | Task |
|----------------|------|
| `/dash/events/[id]/design-tool` route | Task 8 |
| Event ID from params | Task 8 |
| `event` field on image-templates | Task 1 |
| `GET /api/load-image-templates?event=` | Task 1 |
| `POST /api/custom/image-templates` with event/role/type | Task 1 |
| `GET /api/participant-roles?event=` | Task 2 |
| `GET /api/partner-types?event=` | Task 2 |
| List view with design cards | Task 7 |
| PageHeader with New Design button | Task 7 |
| Empty state | Task 7 |
| Canvas editor (variables, save, export, sizes, background, layers) | Tasks 3–7 |
| Variables sidebar tab | Task 4 |
| Background sidebar tab (color + upload) | Task 4 |
| Layers sidebar tab | Task 4 |
| Top bar: name, size, save, export, back | Task 5 |
| CreateDesignDrawer (name, size, role, partner type) | Task 6 |
| On create → open editor immediately | Tasks 6 & 7 |
| 3-layer canvas architecture | Task 3 |
| No undo/redo, no alignment guides, no shape tools | Task 3 |

All spec requirements are covered. No TBDs or placeholder steps remain.
