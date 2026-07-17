# Event Design Tool — Design Spec

**Date:** 2026-07-17  
**Status:** Approved  

---

## Overview

A simplified canvas-based design tool scoped to an event, accessible at `/dash/events/[id]/design-tool`. Allows event admins to create and manage image designs (stored as image-template records) tied to a specific event, participant role, and/or partner type.

---

## Architecture

### Storage

Designs are stored in the existing `image-templates` Payload CMS collection. A new optional `event` relationship field is added to the collection to scope templates to an event.

No new collection is created.

### API

| Method | Route | Purpose |
|--------|-------|---------|
| GET | `/api/load-image-templates?event=[id]` | List designs for event (add `event` filter to existing route) |
| POST | `/api/custom/image-templates` | Create new design (pass `event` ID in body) |
| PATCH | `/api/custom/image-templates/[id]` | Save design updates |
| GET | `/api/participant-roles?event=[id]` | Fetch roles for drawer dropdowns |
| GET | `/api/partner-types?event=[id]` | Fetch partner types for drawer dropdowns |

The `event` filter must be added to the `GET /api/load-image-templates` handler.  
Check whether `/api/participant-roles` and `/api/partner-types` routes already exist with event filtering; add them if not.

---

## File Structure

```
src/app/(frontend)/dash/events/[id]/design-tool/
├── page.tsx                    ← server component; reads params.id, passes eventId down
├── DesignToolClient.tsx        ← client component; owns list ↔ editor view state
├── CreateDesignDrawer.tsx      ← Sheet drawer for new design creation form
└── components/
    ├── canvas-editor.tsx       ← adapted from /dash/image-generator/components/canvas-editor.tsx
    ├── layers-panel.tsx        ← adapted from /dash/image-generator/components/panels/layers-panel.tsx
    └── background-panel.tsx    ← background color picker + image upload (adapted from background-colors-panel.tsx)
```

Payload CMS change:
```
src/collections/ImageTemplates/index.ts  ← add `event` relationship field
```

---

## Views

### List View (default)

- Uses the shared `PageHeader` from `src/components/layout/page-header.tsx`
- Grid of design cards: preview thumbnail, name, dimensions, last-edited date
- "New Design" button (top-right) opens `CreateDesignDrawer`
- Clicking a card transitions to the editor view with that design loaded
- Empty state: "No designs yet — create your first one"
- Fetches designs from `/api/load-image-templates?event=[eventId]`

### Editor View

Replaces the list view. Contains:

**Top bar:**
- Back arrow → returns to list view (no save on back; user must save explicitly)
- Editable template name (inline text input)
- Template size dropdown (3 presets + custom width/height inputs)
- **Save** button — PATCHes current state to `/api/custom/image-templates/[id]`; captures canvas preview as base64 PNG for `previewImage`
- **Export** button — renders final canvas to PNG and triggers browser file download

**Left sidebar — 3 tabs:**

1. **Variables tab** — two sections:
   - Text variables: NAME, COMPANY_NAME, PHONE_NUMBER, EMAIL, COMPANY_POSITION — click to add text-variable element
   - Image variables: PROFILE_IMAGE, COMPANY_LOGO, COMPANY_BANNER — click to add image-variable element

2. **Background tab:**
   - Solid color picker (hex input + color swatch)
   - "Upload background image" button — posts file to media API, sets backgroundImage on template

3. **Layers tab:**
   - Reversed list of canvas elements (top layer first)
   - Per-layer controls: visibility toggle, move up, move down, delete
   - Click layer to select it on canvas

**Canvas:**
- 3-layer architecture (background canvas, content canvas, interaction canvas) copied from image-generator
- Supports: drag, resize (8 corner/edge handles), rotate (handle above element), click to select, double-click to edit text
- No alignment guides, no shape tools, no undo/redo, no formatting toolbar in this version

**Template sizes (presets):**
```
1:1 Social media image   → 540 × 540
16:9 Story image         → 960 × 540
9:16 Social publication  → 540 × 960
Custom                   → user-entered width × height
```

---

## Create New Design Drawer (`CreateDesignDrawer`)

Triggered by "New Design" button. Uses Shadcn `Sheet` (right-side).

**Fields:**
1. **Design name** — text input, required
2. **Template size** — select from 3 presets or "Custom" (reveals width + height number inputs)
3. **Participant Role** — optional single-select; fetched from `/api/participant-roles?event=[eventId]`
4. **Partner Type** — optional single-select; fetched from `/api/partner-types?event=[eventId]`
5. **Create** button

**On submit:**
- POST to `/api/custom/image-templates` with:
  ```json
  {
    "name": "...",
    "width": 540,
    "height": 540,
    "event": "<eventId>",
    "participantRole": ["<roleId>"],   // omit if not selected
    "partnerType": ["<typeId>"]        // omit if not selected
  }
  ```
- On success: close drawer, transition immediately to editor view with the new template loaded

---

## Payload CMS Change

Add to `src/collections/ImageTemplates/index.ts`:

```typescript
{
  name: 'event',
  type: 'relationship',
  relationTo: 'events',
  required: false,
  admin: { position: 'sidebar' },
}
```

Place after the existing `organization` field.

---

## Constraints & Out of Scope

- No undo/redo
- No alignment guides
- No shape tools
- No formatting toolbar (no font size/family controls in sidebar)
- No duplicate/clone design
- No template load dialog
- No public/premium/library flags in this UI (those remain admin-only)
- No multi-participant generation from this page (that lives in the participants/partners tabs)
