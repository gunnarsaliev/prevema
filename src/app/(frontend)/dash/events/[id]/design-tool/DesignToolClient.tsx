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

interface RelationOption {
  id: string | number
  name: string
}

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
  participantRole?: RelationOption[]
  partnerType?: RelationOption[]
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
  const [participantRoleId, setParticipantRoleId] = useState<string>('')
  const [partnerTypeId, setPartnerTypeId] = useState<string>('')
  const [roles, setRoles] = useState<RelationOption[]>([])
  const [partnerTypes, setPartnerTypes] = useState<RelationOption[]>([])
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    fetch(`/api/custom/participant-roles?event=${eventId}`, { credentials: 'include' })
      .then((r) => r.json())
      .then((data) => {
        if (data.success) setRoles(data.roles)
      })
      .catch(() => {})

    fetch(`/api/custom/partner-types?event=${eventId}`, { credentials: 'include' })
      .then((r) => r.json())
      .then((data) => {
        if (data.success) setPartnerTypes(data.partnerTypes)
      })
      .catch(() => {})
  }, [eventId])

  const fetchDesigns = useCallback(async () => {
    setIsLoadingList(true)
    try {
      const res = await fetch(`/api/load-image-templates?event=${eventId}`, {
        credentials: 'include',
      })
      const data = await res.json()
      if (data.success) {
        setDesigns(
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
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
            participantRole: t.participantRole,
            partnerType: t.partnerType,
          })),
        )
      }
    } catch {
      // list stays empty on error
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
    setParticipantRoleId(design.participantRole?.[0] ? String(design.participantRole[0].id) : '')
    setPartnerTypeId(design.partnerType?.[0] ? String(design.partnerType[0].id) : '')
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
      prev.map((el) => (el.id === id ? { ...el, visible: el.visible === false } : el)),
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
      setSelectedTemplate((prev) => ({ ...prev, backgroundImage: dataUrl }))
    }
    reader.readAsDataURL(file)
  }

  const handleSave = async () => {
    if (!editingDesign) return
    setIsSaving(true)

    let previewDataUrl: string | undefined
    try {
      const canvas = canvasRef.current
      if (canvas) {
        previewDataUrl = canvas.toDataURL('image/jpeg', 0.7)
      }
    } catch {
      // preview capture failed — save anyway
    }

    // Strip non-serialisable HTMLImageElement before sending
    const serialisedElements = elements.map(({ image: _image, ...rest }) => rest)

    const body: Record<string, unknown> = {
      name: templateName,
      width: selectedTemplate.width,
      height: selectedTemplate.height,
      elements: serialisedElements,
      participantRole: participantRoleId ? [participantRoleId] : [],
      partnerType: partnerTypeId ? [partnerTypeId] : [],
    }

    const bg = selectedTemplate.backgroundImage
    if (bg.startsWith('#') || bg.startsWith('linear-gradient')) {
      body.backgroundColor = bg
    } else {
      body.backgroundImage = bg
    }

    if (previewDataUrl) body.previewImageBase64 = previewDataUrl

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

  // ——— EDITOR VIEW ———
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
                <TabsTrigger value="variables" className="px-2" title="Variables">
                  <Variable className="w-4 h-4" />
                </TabsTrigger>
                <TabsTrigger value="background" className="px-2" title="Background">
                  <Paintbrush className="w-4 h-4" />
                </TabsTrigger>
                <TabsTrigger value="layers" className="px-2" title="Layers">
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
                    roles={roles}
                    partnerTypes={partnerTypes}
                    participantRoleId={participantRoleId}
                    partnerTypeId={partnerTypeId}
                    onParticipantRoleChange={setParticipantRoleId}
                    onPartnerTypeChange={setPartnerTypeId}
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

  // ——— LIST VIEW ———
  return (
    <div className="container mx-auto px-6 py-6 space-y-6">
      <PageHeader
        title="Design Tool"
        description="Create and manage designs for this event"
        tooltip="Designs are image templates linked to this event"
        button={
          <span
            onClick={() => setDrawerOpen(true)}
            className="flex items-center gap-1 cursor-pointer"
          >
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
                  // eslint-disable-next-line @next/next/no-img-element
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
