'use client'

import { useState, useRef, useEffect, useMemo, useCallback } from 'react'
import { useRouter, useSearchParams, useParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { cn } from '@/lib/utils'
import {
  Palette,
  Settings,
  Paintbrush,
  Layers,
  PanelRightClose,
  PanelRightOpen,
  ChevronLeft,
} from 'lucide-react'
import CanvasEditor from './components/canvas-editor'
import FormattingToolbar from './components/formatting-toolbar'
import { Download, Save, Undo, Redo } from 'lucide-react'
import DesignToolsPanel from './components/panels/design-tools-panel'
import CanvasSettingsPanel from './components/panels/canvas-settings-panel'
import BackgroundColorsPanel from './components/panels/background-colors-panel'
import LayersPanel from './components/panels/layers-panel'
import type { CanvasElement, Template } from '@/components/canvas/types/canvas-element'
import { IMAGE_VARIABLES, TEXT_VARIABLES } from '@/components/canvas/types/canvas-element'
import { restoreTemplateElements, type LoadedTemplate } from './utils/template-restoration'
import { useHistory } from './hooks/use-history'
import { useImageCache } from './hooks/use-image-cache'
import { useKeyboardShortcuts } from './hooks/use-keyboard-shortcuts'
import { useToast } from './hooks/use-toast'
import { Toaster } from './components/ui/toaster'

const toolModules = [
  { id: 'design-tools', label: 'Design Tools', icon: Palette },
  { id: 'canvas-settings', label: 'Canvas Settings', icon: Settings },
  { id: 'background-colors', label: 'Background', icon: Paintbrush },
  { id: 'layers', label: 'Layers', icon: Layers },
]

const templates: Template[] = [
  {
    id: 'social-media-square',
    name: '1:1 Social media image',
    backgroundImage: '#ffffff',
    width: 540,
    height: 540,
  },
  {
    id: 'story-16-9',
    name: '16:9 - Story image',
    backgroundImage: '#ffffff',
    width: 960,
    height: 540,
  },
  {
    id: 'social-publication-9-16',
    name: '9:16 - Social media publication',
    backgroundImage: '#ffffff',
    width: 540,
    height: 960,
  },
]

export default function ImageTemplateGenerator() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const params = useParams()
  const eventId = params?.id ? Number(params.id) : undefined

  // Active sidebar module state
  const [activeModuleId, setActiveModuleId] = useState('design-tools')
  const [rightSidebarOpen, setRightSidebarOpen] = useState(true)

  // Edit mode: Check if we're editing an existing template
  const templateId = searchParams.get('templateId')
  const [editMode] = useState<{
    mode: 'create' | 'edit'
    templateId?: string
    templateName?: string
    originalBackgroundImageId?: number
    originalPreviewImageId?: number
  }>(templateId ? { mode: 'edit', templateId } : { mode: 'create' })

  const [selectedTemplate, setSelectedTemplate] = useState<Template>(templates[0])
  const imageInputRef = useRef<HTMLInputElement>(null)
  const backgroundInputRef = useRef<HTMLInputElement>(null)
  const { currentState, canUndo, canRedo, pushState, undo, redo, clearHistory } = useHistory(
    [],
    null,
  )
  const { loadImage, getImage } = useImageCache()
  const { toast } = useToast()

  // Separate current elements state for real-time updates during dragging
  const [currentElements, setCurrentElements] = useState<CanvasElement[]>([])
  const [currentSelectedElementId, setCurrentSelectedElementId] = useState<string | null>(null)

  // Save/Load template states
  const [showSaveDialog, setShowSaveDialog] = useState(false)
  const [showLoadDialog, setShowLoadDialog] = useState(false)
  const [saveTemplateName, setSaveTemplateName] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [savedTemplates, setSavedTemplates] = useState<any[]>([])

  // Participant roles and partner types for create mode
  const [participantRoles, setParticipantRoles] = useState<{ id: number; name: string }[]>([])
  const [partnerTypes, setPartnerTypes] = useState<{ id: number; name: string }[]>([])
  const [selectedRoleIds, setSelectedRoleIds] = useState<number[]>([])
  const [selectedTypeIds, setSelectedTypeIds] = useState<number[]>([])

  useEffect(() => {
    if (!eventId || editMode.mode !== 'create') return
    const controller = new AbortController()

    Promise.all([
      fetch(`/api/custom/participant-roles?event=${eventId}`, {
        credentials: 'include',
        signal: controller.signal,
      }).then((r) => r.json()),
      fetch(`/api/custom/partner-types?event=${eventId}`, {
        credentials: 'include',
        signal: controller.signal,
      }).then((r) => r.json()),
    ])
      .then(([rolesResult, typesResult]) => {
        if (rolesResult.roles) setParticipantRoles(rolesResult.roles)
        if (typesResult.partnerTypes) setPartnerTypes(typesResult.partnerTypes)
      })
      .catch((err) => {
        if (err.name !== 'AbortError') console.error('Failed to load roles/types:', err)
      })

    return () => controller.abort()
  }, [eventId, editMode.mode])

  // Add memoization for expensive operations:
  const selectedElement = useMemo(
    () => currentElements.find((el) => el.id === currentSelectedElementId) ?? null,
    [currentElements, currentSelectedElementId],
  )

  // Keyboard shortcuts handlers
  const handleUndo = useCallback(() => {
    console.log('Undo handler called, canUndo:', canUndo)
    if (canUndo) {
      const previousState = undo()
      if (previousState) {
        console.log('Undo successful, restoring state:', previousState)
        // State will be synced via useEffect
      }
    }
  }, [undo, canUndo])

  const handleRedo = useCallback(() => {
    console.log('Redo handler called, canRedo:', canRedo)
    if (canRedo) {
      const nextState = redo()
      if (nextState) {
        console.log('Redo successful, restoring state:', nextState)
        // State will be synced via useEffect
      }
    }
  }, [redo, canRedo])

  const handleDeleteSelected = useCallback(() => {
    console.log('Delete selected called, selectedId:', currentSelectedElementId)
    if (currentSelectedElementId) {
      deleteElement(currentSelectedElementId)
    }
  }, [currentSelectedElementId])

  // Setup keyboard shortcuts
  useKeyboardShortcuts({
    onUndo: handleUndo,
    onRedo: handleRedo,
    onDelete: handleDeleteSelected,
    canUndo,
    canRedo,
    hasSelection: !!currentSelectedElementId,
  })

  // Optimize template change handler:
  const handleTemplateChange = useCallback(
    (templateId: string) => {
      const template = templates.find((t) => t.id === templateId)
      if (template && template.id !== selectedTemplate.id) {
        setSelectedTemplate(template)
        const newElements: CanvasElement[] = []
        setCurrentElements(newElements)
        setCurrentSelectedElementId(null)
        pushState(newElements, null)
      }
    },
    [selectedTemplate.id, pushState],
  )

  // Sync with history state - FIXED to properly handle undo/redo
  useEffect(() => {
    console.log('Syncing with history state:', currentState)

    // Only update if the state is actually different to avoid infinite loops
    const elementsChanged =
      currentElements.length !== currentState.elements.length ||
      currentElements.some((element, index) => {
        const historyElement = currentState.elements[index]
        return (
          !historyElement ||
          element.id !== historyElement.id ||
          element.x !== historyElement.x ||
          element.y !== historyElement.y ||
          element.width !== historyElement.width ||
          element.height !== historyElement.height ||
          element.rotation !== historyElement.rotation ||
          element.text !== historyElement.text ||
          element.visible !== historyElement.visible
        )
      })

    const selectionChanged = currentSelectedElementId !== currentState.selectedElementId

    if (elementsChanged || selectionChanged) {
      console.log('Updating current state from history')
      setCurrentElements(currentState.elements)
      setCurrentSelectedElementId(currentState.selectedElementId)
    }
  }, [currentState]) // Removed currentElements and currentSelectedElementId from deps to avoid loops

  // Restore images from cache when elements change
  useEffect(() => {
    const restoreImages = async () => {
      const elementsToRestore = currentElements.filter(
        (element) => element.type === 'image' && element.imageData && !element.image,
      )

      if (elementsToRestore.length === 0) return

      const updatedElements = await Promise.all(
        currentElements.map(async (element) => {
          if (element.type === 'image' && element.imageData && !element.image) {
            try {
              const cachedImage = getImage(element.imageData.src)
              if (cachedImage) {
                return { ...element, image: cachedImage }
              } else {
                const loadedImage = await loadImage(element.imageData.src)
                return { ...element, image: loadedImage }
              }
            } catch (error) {
              console.error('Failed to restore image:', error)
              return element
            }
          }
          return element
        }),
      )

      // Check if there are actual changes
      const hasChanges = updatedElements.some((element, index) => {
        const original = currentElements[index]
        return original && element.image !== original.image
      })

      if (hasChanges) {
        setCurrentElements(updatedElements)
      }
    }

    restoreImages()
  }, [currentElements, loadImage, getImage])

  // Optimize image upload with better error handling:
  const handleImageUpload = useCallback(
    (file: File) => {
      if (!file.type.startsWith('image/')) {
        toast({
          title: 'Invalid File',
          description: 'Please select a valid image file.',
          variant: 'destructive',
        })
        return
      }

      if (file.size > 10 * 1024 * 1024) {
        // 10MB limit
        toast({
          title: 'File Too Large',
          description: 'Image file is too large. Please select a file smaller than 10MB.',
          variant: 'destructive',
        })
        return
      }

      const reader = new FileReader()
      reader.onload = (e) => {
        const img = new Image()
        img.crossOrigin = 'anonymous'

        img.onload = () => {
          try {
            const aspectRatio = img.width / img.height
            const defaultSize = 100
            const width = defaultSize
            const height = defaultSize / aspectRatio

            const newElement: CanvasElement = {
              id: `image-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
              type: 'image',
              x: 50,
              y: 50,
              width: width,
              height: height,
              image: img,
              imageData: {
                src: e.target?.result as string,
                width: img.width,
                height: img.height,
              },
              draggable: true,
              visible: true,
              rotation: 0,
              aspectRatio: aspectRatio,
              originalWidth: img.width,
              originalHeight: img.height,
            }

            const newElements = [...currentElements, newElement]
            setCurrentElements(newElements)
            setCurrentSelectedElementId(null)
            pushState(newElements, null)
          } catch (error) {
            console.error('Error processing image:', error)
            toast({
              title: 'Processing Error',
              description: 'Failed to process image. Please try again.',
              variant: 'destructive',
            })
          }
        }

        img.onerror = () => {
          toast({
            title: 'Load Error',
            description: 'Failed to load image. Please try a different file.',
            variant: 'destructive',
          })
        }

        img.src = e.target?.result as string
      }

      reader.onerror = () => {
        toast({
          title: 'Read Error',
          description: 'Failed to read file. Please try again.',
          variant: 'destructive',
        })
      }

      reader.readAsDataURL(file)
    },
    [currentElements, pushState, toast],
  )

  const handleBackgroundUpload = (file: File) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      const img = new window.Image()
      img.crossOrigin = 'anonymous'
      img.onload = () => {
        setSelectedTemplate((prev) => ({
          ...prev,
          backgroundImage: e.target?.result as string,
        }))
      }
      img.onerror = () => {
        toast({
          title: 'Load Error',
          description: 'Failed to load background image. Please try a different file.',
          variant: 'destructive',
        })
      }
      img.src = e.target?.result as string
    }
    reader.onerror = () => {
      toast({
        title: 'Read Error',
        description: 'Failed to read file. Please try again.',
        variant: 'destructive',
      })
    }
    reader.readAsDataURL(file)
  }

  const addTextElement = () => {
    const text = 'Your Name Here'
    const fontSize = 24
    const fontFamily = 'Arial'
    const fontWeight = 'normal'
    const fontStyle = 'normal'

    const newElement: CanvasElement = {
      id: `text-${Date.now()}`,
      type: 'text',
      x: 100,
      y: 100,
      text: text,
      fontSize: fontSize,
      fontFamily: fontFamily,
      fontWeight: fontWeight,
      fontStyle: fontStyle,
      fill: '#000000',
      draggable: true,
      visible: true,
      rotation: 0,
      width: 200, // Fixed initial width
      height: 40, // Fixed initial height
    }
    const newElements = [...currentElements, newElement]
    setCurrentElements(newElements)
    setCurrentSelectedElementId(null)
    pushState(newElements, null)
  }

  const addTextVariable = (variableType: string, variableName: string) => {
    const fontSize = 16
    const fontFamily = 'Arial'
    const fontWeight = 'normal'
    const fontStyle = 'normal'

    const newElement: CanvasElement = {
      id: `text-variable-${Date.now()}`,
      type: 'text-variable',
      x: 100,
      y: 100,
      width: 200,
      height: 40,
      fontSize: fontSize,
      fontFamily: fontFamily,
      fontWeight: fontWeight,
      fontStyle: fontStyle,
      fill: '#000000',
      draggable: true,
      visible: true,
      rotation: 0,
      variableType,
      variableName,
    }
    const newElements = [...currentElements, newElement]
    setCurrentElements(newElements)
    setCurrentSelectedElementId(null)
    pushState(newElements, null)
  }

  const addImageVariable = (variableType: string, variableName: string) => {
    const newElement: CanvasElement = {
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
      aspectRatio: 1.5, // Default aspect ratio for image variables
    }
    const newElements = [...currentElements, newElement]
    setCurrentElements(newElements)
    setCurrentSelectedElementId(null)
    pushState(newElements, null)
  }

  const addShape = (shapeType: 'square' | 'circle' | 'triangle' | 'star') => {
    const newElement: CanvasElement = {
      id: `shape-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      type: 'shape',
      shapeType,
      x: 100,
      y: 100,
      width: 100,
      height: 100,
      fill: '#3b82f6', // Default blue color
      stroke: '#1e40af', // Darker blue stroke
      strokeWidth: 2,
      draggable: true,
      visible: true,
      rotation: 0,
    }
    const newElements = [...currentElements, newElement]
    setCurrentElements(newElements)
    setCurrentSelectedElementId(null)
    pushState(newElements, null)
  }

  // Real-time element update (for dragging, resizing, etc.)
  const updateElement = (id: string, updates: Partial<CanvasElement>) => {
    const newElements = currentElements.map((el) => {
      if (el.id === id) {
        const updatedElement = { ...el, ...updates }

        // Maintain aspect ratio for images and image variables when resizing
        if (
          (el.type === 'image' || el.type === 'image-variable') &&
          el.aspectRatio &&
          (updates.width || updates.height)
        ) {
          if (updates.width && !updates.height) {
            updatedElement.height = updates.width / el.aspectRatio
          } else if (updates.height && !updates.width) {
            updatedElement.width = updates.height * el.aspectRatio
          }
        }

        return updatedElement
      }
      return el
    })

    // Always update current elements for real-time feedback
    setCurrentElements(newElements)

    // DON'T push to history here - history is only pushed on mouse up via handleElementDragEnd
    // This prevents intermediate states from polluting the history during drag/resize operations
  }

  // Save state after drag/resize operations complete
  const handleElementDragEnd = (id: string, updates: Partial<CanvasElement>) => {
    console.log('✅ handleElementDragEnd called:', {
      id,
      updates,
      currentElementsCount: currentElements.length,
      elementExists: currentElements.some((el) => el.id === id),
    })

    // Find the element before mapping
    const elementExists = currentElements.find((el) => el.id === id)
    if (!elementExists) {
      console.error('❌ Element not found in handleElementDragEnd:', {
        id,
        availableIds: currentElements.map((el) => el.id),
      })
      // If element doesn't exist, we can't update it - don't push empty state!
      return
    }

    const newElements = currentElements.map((el) => (el.id === id ? { ...el, ...updates } : el))

    // CRITICAL: Validate that we're not about to push an empty state
    if (newElements.length === 0) {
      console.error('❌ BLOCKED: Attempted to push empty state to history!')
      return
    }

    console.log('✅ New elements after drag end:', {
      count: newElements.length,
      updatedElement: newElements.find((el) => el.id === id),
    })
    setCurrentElements(newElements)
    pushState(newElements, currentSelectedElementId)
  }

  const deleteElement = useCallback(
    (id: string) => {
      console.log('Deleting element:', id)
      const newElements = currentElements.filter((el) => el.id !== id)
      setCurrentElements(newElements)
      setCurrentSelectedElementId(null)
      pushState(newElements, null)
    },
    [currentElements, pushState],
  )

  const resetCanvas = () => {
    setCurrentElements([])
    setCurrentSelectedElementId(null)
    clearHistory()
  }

  // Layer control functions
  const moveToFront = (id: string) => {
    const element = currentElements.find((el) => el.id === id)
    if (!element) return
    const filtered = currentElements.filter((el) => el.id !== id)
    const newElements = [...filtered, element]
    setCurrentElements(newElements)
    pushState(newElements, currentSelectedElementId)
  }

  const moveToBack = (id: string) => {
    const element = currentElements.find((el) => el.id === id)
    if (!element) return
    const filtered = currentElements.filter((el) => el.id !== id)
    const newElements = [element, ...filtered]
    setCurrentElements(newElements)
    pushState(newElements, currentSelectedElementId)
  }

  const moveForward = (id: string) => {
    const currentIndex = currentElements.findIndex((el) => el.id === id)
    if (currentIndex === -1 || currentIndex === currentElements.length - 1) return

    const newElements = [...currentElements]
    const element = newElements[currentIndex]
    newElements[currentIndex] = newElements[currentIndex + 1]
    newElements[currentIndex + 1] = element
    setCurrentElements(newElements)
    pushState(newElements, currentSelectedElementId)
  }

  const moveBackward = (id: string) => {
    const currentIndex = currentElements.findIndex((el) => el.id === id)
    if (currentIndex === -1 || currentIndex === 0) return

    const newElements = [...currentElements]
    const element = newElements[currentIndex]
    newElements[currentIndex] = newElements[currentIndex - 1]
    newElements[currentIndex - 1] = element
    setCurrentElements(newElements)
    pushState(newElements, currentSelectedElementId)
  }

  const toggleVisibility = (id: string) => {
    const newElements = currentElements.map((el) =>
      el.id === id ? { ...el, visible: el.visible !== false ? false : true } : el,
    )
    setCurrentElements(newElements)
    pushState(newElements, currentSelectedElementId)
  }

  const handleElementSelect = (id: string | null) => {
    console.log('📌 handleElementSelect called:', {
      id,
      currentElementsCount: currentElements.length,
    })
    setCurrentSelectedElementId(id)
    // Don't push state on selection changes - only push on actual element modifications
    // This was causing empty states to be pushed to history after drag operations
  }

  // Add performance monitoring for development
  const performanceMonitor = useCallback(() => {
    if (process.env.NODE_ENV === 'development') {
      console.log('Elements count:', currentElements.length)
      console.log('History size:', canUndo ? 'Available' : 'Empty')
    }
  }, [currentElements.length, canUndo])

  useEffect(() => {
    performanceMonitor()
  }, [performanceMonitor])

  // Load template if in edit mode
  useEffect(() => {
    if (editMode.mode !== 'edit' || !editMode.templateId) return

    const controller = new AbortController()

    const loadTemplate = async () => {
      try {
        const response = await fetch('/api/load-image-templates', {
          credentials: 'include',
          signal: controller.signal,
        })

        if (!response.ok) {
          throw new Error('Failed to load templates')
        }

        const result = (await response.json()) as { templates: any[] }
        const template = result.templates?.find((t) => String(t.id) === editMode.templateId)

        if (template) {
          console.log('Loading template for editing:', template.name)

          // Store original IDs for relationships before loading
          editMode.templateName = template.name
          editMode.originalBackgroundImageId = template.backgroundImageId
          editMode.originalPreviewImageId = template.previewImageId

          await handleApplyTemplate(template)
        } else {
          toast({
            title: 'Template Not Found',
            description: 'The template you are trying to edit could not be found.',
            variant: 'destructive',
          })
          router.push('/dash/assets')
        }
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') return
        console.error('Failed to load template:', error)
        toast({
          title: 'Load Failed',
          description: 'Failed to load template for editing.',
          variant: 'destructive',
        })
      }
    }

    loadTemplate()

    return () => {
      controller.abort()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editMode.mode, editMode.templateId])

  // Save template handler
  const handleSaveTemplate = async () => {
    // In edit mode, skip the dialog and save directly
    if (editMode.mode === 'edit') {
      await saveTemplateToServer()
      return
    }

    // In create mode, check if there's a title provided
    if (saveTemplateName.trim()) {
      // Title exists, save directly without showing modal
      await saveTemplateToServer()
    } else {
      // No title provided, show the save dialog modal
      setShowSaveDialog(true)
    }
  }

  // Actual save logic extracted to a separate function
  const saveTemplateToServer = async () => {
    setIsSaving(true)

    // Deselect any selected element before taking screenshot
    const previousSelectedElementId = currentSelectedElementId
    setCurrentSelectedElementId(null)

    // Wait for the next frame to ensure the canvas has been redrawn without selection
    await new Promise((resolve) => setTimeout(resolve, 50))

    try {
      // Get canvas preview as base64 with compression - composite all layers
      const canvases = document.querySelectorAll<HTMLCanvasElement>('.relative.inline-block canvas')
      let previewBase64: string | undefined

      if (canvases.length === 3) {
        // Create a composite canvas from all layers (excluding interaction layer)
        const compositeCanvas = document.createElement('canvas')
        compositeCanvas.width = selectedTemplate.width
        compositeCanvas.height = selectedTemplate.height
        const compositeCtx = compositeCanvas.getContext('2d', { alpha: false })

        if (compositeCtx) {
          // Draw background and content layers
          compositeCtx.drawImage(canvases[0], 0, 0) // Background
          compositeCtx.drawImage(canvases[1], 0, 0) // Content

          // Create a smaller preview (max 800px width) to reduce payload size
          const maxWidth = 800
          const scale = Math.min(1, maxWidth / compositeCanvas.width)

          if (scale < 1) {
            // Create a temporary canvas for resizing
            const tempCanvas = document.createElement('canvas')
            tempCanvas.width = compositeCanvas.width * scale
            tempCanvas.height = compositeCanvas.height * scale
            const ctx = tempCanvas.getContext('2d')

            if (ctx) {
              ctx.drawImage(compositeCanvas, 0, 0, tempCanvas.width, tempCanvas.height)
              // Use JPEG with quality 0.8 for better compression
              previewBase64 = tempCanvas.toDataURL('image/jpeg', 0.8)
            }
          } else {
            // Use JPEG with quality 0.8 for better compression
            previewBase64 = compositeCanvas.toDataURL('image/jpeg', 0.8)
          }
        }
      }

      // Prepare template data
      const templateData: any = {
        name: editMode.mode === 'edit' ? editMode.templateName : saveTemplateName,
        isPublic: false,
        isPremium: false,
        width: selectedTemplate.width,
        height: selectedTemplate.height,
        elements: currentElements,
        ...(editMode.mode === 'create' && eventId ? { event: eventId } : {}),
        ...(editMode.mode === 'create' && selectedRoleIds.length > 0
          ? { participantRole: selectedRoleIds }
          : {}),
        ...(editMode.mode === 'create' && selectedTypeIds.length > 0
          ? { partnerType: selectedTypeIds }
          : {}),
      }

      console.log('💾 Save - Background debug:', {
        mode: editMode.mode,
        backgroundImage: selectedTemplate.backgroundImage,
        backgroundImageType: typeof selectedTemplate.backgroundImage,
        originalBackgroundImageId: editMode.originalBackgroundImageId,
      })

      // Determine if backgroundImage is a color (hex code), gradient, or image (data URL/URL)
      const isBackgroundColor =
        selectedTemplate.backgroundImage &&
        typeof selectedTemplate.backgroundImage === 'string' &&
        selectedTemplate.backgroundImage.startsWith('#')

      const isBackgroundGradient =
        selectedTemplate.backgroundImage &&
        typeof selectedTemplate.backgroundImage === 'string' &&
        selectedTemplate.backgroundImage.startsWith('linear-gradient')

      const isBackgroundImageData =
        selectedTemplate.backgroundImage &&
        typeof selectedTemplate.backgroundImage === 'string' &&
        selectedTemplate.backgroundImage.startsWith('data:')

      console.log('💾 Save - Background type check:', {
        isBackgroundColor,
        isBackgroundGradient,
        isBackgroundImageData,
      })

      // Set backgroundColor or backgroundImage
      if (isBackgroundColor || isBackgroundGradient) {
        // It's a color or gradient, save to backgroundColor field
        console.log('💾 Save - Setting backgroundColor:', selectedTemplate.backgroundImage)
        templateData.backgroundColor = selectedTemplate.backgroundImage
        // Clear backgroundImage field to avoid confusion
        templateData.backgroundImage = null
      } else if (isBackgroundImageData) {
        // It's a new image (base64), upload it
        console.log('💾 Save - Setting backgroundImage (base64)')
        templateData.backgroundImage = selectedTemplate.backgroundImage
        // Clear backgroundColor since we're using an image
        templateData.backgroundColor = null
      } else if (editMode.mode === 'edit' && editMode.originalBackgroundImageId) {
        // In edit mode, keep the original background image ID if not changed
        console.log(
          '💾 Save - Keeping original backgroundImage ID:',
          editMode.originalBackgroundImageId,
        )
        templateData.backgroundImage = editMode.originalBackgroundImageId
      } else if (editMode.mode === 'create' && selectedTemplate.backgroundImage) {
        // In create mode, set the backgroundImage
        console.log('💾 Save - Creating with backgroundImage:', selectedTemplate.backgroundImage)
        templateData.organization = '' // Will be auto-populated from user session in API
        templateData.backgroundImage = selectedTemplate.backgroundImage
      } else {
        console.log('💾 Save - No background set (will use default white)')
      }

      // Only add preview in edit mode if we have a new one
      if (editMode.mode === 'edit' && previewBase64) {
        templateData.previewImageBase64 = previewBase64
      } else if (editMode.mode === 'create') {
        templateData.previewImageBase64 = previewBase64
      }

      // Log template dimensions and element coordinates for debugging alignment
      console.log('📐 Template dimensions:', {
        mode: editMode.mode,
        width: selectedTemplate.width,
        height: selectedTemplate.height,
        elementCount: currentElements.length,
        elementSample: currentElements.slice(0, 2).map((el) => ({
          type: el.type,
          x: el.x,
          y: el.y,
          width: el.width,
          height: el.height,
        })),
      })

      // Call appropriate API based on mode
      const apiUrl =
        editMode.mode === 'edit'
          ? `/api/custom/image-templates/${editMode.templateId}`
          : '/api/save-image-template'
      const method = editMode.mode === 'edit' ? 'PATCH' : 'POST'

      console.log(`${editMode.mode === 'edit' ? 'Updating' : 'Saving'} template:`, {
        mode: editMode.mode,
        url: apiUrl,
        name: templateData.name,
        isPublic: templateData.isPublic,
        isPremium: templateData.isPremium,
        width: templateData.width,
        height: templateData.height,
        backgroundImage:
          typeof templateData.backgroundImage === 'string'
            ? templateData.backgroundImage.substring(0, 50) + '...'
            : templateData.backgroundImage,
        elementsCount: templateData.elements.length,
        elementTypes: templateData.elements.map((el: CanvasElement) => ({
          type: el.type,
          id: el.id,
          variableName: el.variableName,
        })),
        hasPreview: !!previewBase64,
      })

      const response = await fetch(apiUrl, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(templateData),
      })

      if (!response.ok) {
        const error = (await response.json()) as { error?: string }
        throw new Error(
          error.error || `Failed to ${editMode.mode === 'edit' ? 'update' : 'save'} template`,
        )
      }

      const result = (await response.json()) as { template: { name: string } }
      toast({
        title: 'Success',
        description: `Template "${result.template.name}" ${editMode.mode === 'edit' ? 'updated' : 'saved'} successfully!`,
      })

      // Reset form
      setSaveTemplateName('')
      setShowSaveDialog(false)

      router.push('/dash/assets')
    } catch (error) {
      console.error('Save template error:', error)
      toast({
        title: 'Save Failed',
        description: error instanceof Error ? error.message : 'Failed to save template',
        variant: 'destructive',
      })
    } finally {
      setIsSaving(false)
      // Restore the previous selection after screenshot is taken
      setCurrentSelectedElementId(previousSelectedElementId)
    }
  }

  // Load templates handler
  const handleLoadTemplates = async () => {
    setIsLoading(true)
    setShowLoadDialog(true)
    try {
      const response = await fetch('/api/load-image-templates', {
        credentials: 'include',
      })

      if (!response.ok) {
        throw new Error('Failed to load templates')
      }

      const result = (await response.json()) as { templates: any[] }
      setSavedTemplates(result.templates || [])
    } catch (error) {
      console.error('Load templates error:', error)
      toast({
        title: 'Load Failed',
        description: 'Failed to load templates',
        variant: 'destructive',
      })
      setShowLoadDialog(false)
    } finally {
      setIsLoading(false)
    }
  }

  // Apply loaded template
  // Requirements: 1.1, 1.2, 1.3, 1.4, 5.1, 5.2, 5.3, 5.4, 6.3, 6.4
  const handleApplyTemplate = async (template: LoadedTemplate) => {
    console.log('📥 Loading template:', template.name)
    console.log('📥 Template data:', {
      id: template.id,
      backgroundColor: template.backgroundColor,
      backgroundImage: template.backgroundImage,
      elements: template.elements,
      width: template.width,
      height: template.height,
    })

    // 1. Restore canvas dimensions and background
    // Requirements: 5.1, 5.2, 5.3, 5.4
    // backgroundImage holds actual image URLs; backgroundColor holds hex/gradient strings.
    // Image URL takes priority — fall back to color only when no image is present.
    const finalBackgroundImage = template.backgroundImage || template.backgroundColor || ''
    console.log('📥 Final backgroundImage to apply:', finalBackgroundImage)

    setSelectedTemplate({
      id: `loaded-${template.id}`,
      name: template.name,
      backgroundImage: finalBackgroundImage,
      width: template.width,
      height: template.height,
    })

    // 2. Restore elements using the template restoration utility
    // Requirements: 1.1, 1.2, 1.3, 1.4
    const { elements, errors } = await restoreTemplateElements(template.elements)

    // 3. Log any restoration errors to console
    // Requirements: 6.4 (partial - error logging)
    if (errors.length > 0) {
      console.warn('Some elements failed to restore:', errors)
    }

    // Log loaded template dimensions and element coordinates for debugging alignment
    console.log('📐 Loaded template dimensions:', {
      width: template.width,
      height: template.height,
      elementCount: elements.length,
      elementSample: elements.slice(0, 2).map((el) => ({
        type: el.type,
        x: el.x,
        y: el.y,
        width: el.width,
        height: el.height,
      })),
    })

    // 4. Update state with restored elements
    setCurrentElements(elements)

    // 5. Deselect any previously selected element
    // Requirements: 6.4
    setCurrentSelectedElementId(null)

    // 6. Clear undo/redo history and set the loaded elements as the initial state
    // Requirements: 6.3
    // Pass the elements to clearHistory so it initializes with them instead of empty
    clearHistory(elements, null)

    // Close dialog
    setShowLoadDialog(false)
    toast({
      title: 'Success',
      description: `Template "${template.name}" loaded successfully!`,
    })
  }

  // Handle back navigation
  const handleBack = () => {
    router.push('/dash/assets')
  }

  // Export image handler - composites all canvas layers
  const handleExportImage = () => {
    // Get all three canvas layers
    const canvases = document.querySelectorAll<HTMLCanvasElement>('.relative.inline-block canvas')

    if (canvases.length === 3) {
      // Create a composite canvas
      const compositeCanvas = document.createElement('canvas')
      compositeCanvas.width = selectedTemplate.width
      compositeCanvas.height = selectedTemplate.height
      const ctx = compositeCanvas.getContext('2d', { alpha: false })

      if (ctx) {
        // Draw each layer onto the composite canvas
        // Layer 0: Background
        ctx.drawImage(canvases[0], 0, 0)
        // Layer 1: Content (elements)
        ctx.drawImage(canvases[1], 0, 0)
        // Layer 2: Interaction (skip - we don't want selection handles in export)
        // ctx.drawImage(canvases[2], 0, 0)

        // Export the composite
        const link = document.createElement('a')
        link.download = `${selectedTemplate.name.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}.png`
        link.href = compositeCanvas.toDataURL('image/png')
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
      }
    } else {
      // Fallback to old method if canvas structure changed
      const canvas = document.querySelector('canvas') as HTMLCanvasElement
      if (canvas) {
        const link = document.createElement('a')
        link.download = `${selectedTemplate.name.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}.png`
        link.href = canvas.toDataURL('image/png')
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
      }
    }
  }

  // Custom panel content for sidebar - switches based on active module
  const customPanelContent = useMemo(() => {
    switch (activeModuleId) {
      case 'design-tools':
        return (
          <DesignToolsPanel
            onAddText={addTextElement}
            onAddImage={() => imageInputRef.current?.click()}
            onAddShape={addShape}
            onAddTextVariable={addTextVariable}
            onAddImageVariable={addImageVariable}
            textVariables={TEXT_VARIABLES}
            imageVariables={IMAGE_VARIABLES}
          />
        )
      case 'canvas-settings':
        return (
          <CanvasSettingsPanel
            selectedTemplate={selectedTemplate}
            onTemplateUpdate={(updates) =>
              setSelectedTemplate((prev) => ({
                ...prev,
                ...updates,
              }))
            }
          />
        )
      case 'background-colors':
        return (
          <BackgroundColorsPanel
            selectedTemplate={selectedTemplate}
            onTemplateUpdate={(updates) =>
              setSelectedTemplate((prev) => ({
                ...prev,
                ...updates,
              }))
            }
            onBackgroundImageUpload={() => backgroundInputRef.current?.click()}
          />
        )
      case 'layers':
        return (
          <LayersPanel
            elements={currentElements}
            selectedElementId={currentSelectedElementId}
            onElementSelect={handleElementSelect}
            onMoveToFront={moveToFront}
            onMoveToBack={moveToBack}
            onMoveForward={moveForward}
            onMoveBackward={moveBackward}
            onToggleVisibility={toggleVisibility}
            onDeleteElement={deleteElement}
          />
        )
      default:
        return null
    }
  }, [
    activeModuleId,
    addTextElement,
    addShape,
    addTextVariable,
    addImageVariable,
    selectedTemplate,
    currentElements,
    currentSelectedElementId,
    handleElementSelect,
    moveToFront,
    moveToBack,
    moveForward,
    moveBackward,
    toggleVisibility,
    deleteElement,
  ])

  return (
    <>
      {/* Hidden file inputs */}
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) handleImageUpload(file)
        }}
      />
      <input
        ref={backgroundInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) handleBackgroundUpload(file)
        }}
      />

      {/* Top Header Bar */}
      <div className="flex items-center gap-2 border-b border-border bg-background px-3 py-2 shrink-0">
        {/* Back button */}
        <Button size="sm" variant="ghost" onClick={handleBack} className="h-8 gap-1.5 text-sm">
          <ChevronLeft className="w-4 h-4" />
          <span className="hidden sm:inline">Back</span>
        </Button>

        <div className="w-px h-5 bg-border" />

        {/* Editable template name */}
        <input
          type="text"
          value={editMode.mode === 'edit' ? (editMode.templateName ?? '') : saveTemplateName}
          onChange={(e) => {
            if (editMode.mode === 'edit') {
              editMode.templateName = e.target.value
            } else {
              setSaveTemplateName(e.target.value)
            }
          }}
          placeholder="Enter template name..."
          className="h-8 px-2 text-sm border border-input bg-background text-foreground rounded-md focus:outline-none focus:ring-2 focus:ring-ring w-48"
        />

        {/* Canvas size selector */}
        <select
          value={selectedTemplate.id}
          onChange={(e) => handleTemplateChange(e.target.value)}
          className="h-8 px-2 text-sm border border-input bg-background text-foreground rounded-md focus:outline-none focus:ring-2 focus:ring-ring"
        >
          {templates.map((template) => (
            <option key={template.id} value={template.id}>
              {template.name}
            </option>
          ))}
        </select>

        {/* Participant role and partner type selects — create mode only */}
        {editMode.mode === 'create' && participantRoles.length > 0 && (
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-muted-foreground whitespace-nowrap">Roles</span>
            <select
              multiple
              value={selectedRoleIds.map(String)}
              onChange={(e) => {
                const selected = Array.from(e.target.selectedOptions).map((o) => Number(o.value))
                setSelectedRoleIds(selected)
              }}
              className="text-sm border border-input bg-background text-foreground rounded-md focus:outline-none focus:ring-2 focus:ring-ring"
              title="Select participant roles (Ctrl/Cmd+click for multiple)"
              size={Math.min(participantRoles.length, 3)}
            >
              {participantRoles.map((role) => (
                <option key={role.id} value={role.id}>
                  {role.name}
                </option>
              ))}
            </select>
          </div>
        )}

        {editMode.mode === 'create' && partnerTypes.length > 0 && (
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-muted-foreground whitespace-nowrap">Partner types</span>
            <select
              multiple
              value={selectedTypeIds.map(String)}
              onChange={(e) => {
                const selected = Array.from(e.target.selectedOptions).map((o) => Number(o.value))
                setSelectedTypeIds(selected)
              }}
              className="text-sm border border-input bg-background text-foreground rounded-md focus:outline-none focus:ring-2 focus:ring-ring"
              title="Select partner types (Ctrl/Cmd+click for multiple)"
              size={Math.min(partnerTypes.length, 3)}
            >
              {partnerTypes.map((type) => (
                <option key={type.id} value={type.id}>
                  {type.name}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="flex-1" />

        {/* Undo/Redo */}
        <Button
          size="sm"
          variant="ghost"
          onClick={handleUndo}
          disabled={!canUndo}
          className="h-8 w-8 p-0"
          title="Undo (Ctrl+Z)"
        >
          <Undo className="w-4 h-4" />
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={handleRedo}
          disabled={!canRedo}
          className="h-8 w-8 p-0"
          title="Redo (Ctrl+Shift+Z)"
        >
          <Redo className="w-4 h-4" />
        </Button>

        <div className="w-px h-5 bg-border" />

        {/* Export */}
        <Button size="sm" variant="outline" onClick={handleExportImage} className="h-8 gap-1.5">
          <Download className="w-4 h-4" />
          <span>Export</span>
        </Button>

        {/* Save */}
        <Button
          size="sm"
          variant="default"
          onClick={handleSaveTemplate}
          disabled={isSaving}
          className="h-8 gap-1.5"
        >
          <Save className="w-4 h-4" />
          <span>{isSaving ? 'Saving...' : editMode.mode === 'edit' ? 'Update' : 'Save'}</span>
        </Button>
      </div>

      <div className="flex h-full min-h-0 flex-1 overflow-hidden">
        {/* Canvas Area */}
        <div className="flex flex-1 flex-col overflow-hidden h-full">
          {/* Formatting Toolbar */}
          <div className="flex items-center">
            <div className="flex-1">
              <FormattingToolbar
                selectedElement={selectedElement}
                onElementUpdate={updateElement}
                onDeleteElement={deleteElement}
              />
            </div>
            <div className="border-b border-border px-2 py-3 flex items-center">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setRightSidebarOpen((prev) => !prev)}
                className="h-8 w-8 p-0"
                title={rightSidebarOpen ? 'Close Settings' : 'Open Settings'}
              >
                {rightSidebarOpen ? (
                  <PanelRightClose className="h-4 w-4" />
                ) : (
                  <PanelRightOpen className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>

          {/* Canvas Container - Scrollable independently with ScrollArea */}
          <ScrollArea className="flex-1 h-full bg-muted/20 dark:bg-background">
            <div className="flex items-center justify-center h-full py-10 px-10">
              <CanvasEditor
                selectedTemplate={selectedTemplate}
                elements={currentElements}
                selectedElementId={currentSelectedElementId}
                onElementSelect={handleElementSelect}
                onElementUpdate={updateElement}
                onElementDragEnd={handleElementDragEnd}
                onReset={resetCanvas}
                onMoveToFront={moveToFront}
                onMoveToBack={moveToBack}
                onMoveForward={moveForward}
                onMoveBackward={moveBackward}
                onToggleVisibility={toggleVisibility}
                onDeleteElement={deleteElement}
              />
            </div>
          </ScrollArea>
        </div>

        {/* Right Sidebar - Collapsible settings panel */}
        {rightSidebarOpen && (
          <div className="w-[320px] shrink-0 border-l border-border bg-background flex flex-col h-full">
            <div className="border-b p-2">
              <div className="flex items-center gap-1">
                {toolModules.map((module) => {
                  const Icon = module.icon
                  const isActive = activeModuleId === module.id
                  return (
                    <button
                      key={module.id}
                      type="button"
                      onClick={() => setActiveModuleId(module.id)}
                      className={cn(
                        'flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground',
                        isActive && 'bg-accent text-accent-foreground',
                      )}
                      title={module.label}
                    >
                      <Icon className="size-5" />
                    </button>
                  )
                })}
              </div>
            </div>
            <ScrollArea className="flex-1 overflow-hidden">
              <div className="p-4">{customPanelContent}</div>
            </ScrollArea>
          </div>
        )}
      </div>

      {/* Save Template Dialog */}
      {showSaveDialog && (
        <div
          className="fixed inset-0 bg-black/50 dark:bg-black/70 flex items-center justify-center z-50 backdrop-blur-sm"
          onClick={() => setShowSaveDialog(false)}
        >
          <div
            className="bg-card border border-border rounded-lg p-6 max-w-md w-full mx-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-semibold mb-4 text-foreground">Save Template</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1 text-foreground">
                  Template Name
                </label>
                <input
                  type="text"
                  value={saveTemplateName}
                  onChange={(e) => setSaveTemplateName(e.target.value)}
                  className="w-full px-3 py-2 border border-input bg-background text-foreground rounded-md focus:outline-none focus:ring-2 focus:ring-ring"
                  placeholder="e.g., Business Card - Blue Theme"
                />
              </div>
              <div className="flex gap-2 justify-end mt-6">
                <Button variant="outline" onClick={() => setShowSaveDialog(false)}>
                  Cancel
                </Button>
                <Button onClick={handleSaveTemplate} disabled={isSaving}>
                  {isSaving ? 'Saving...' : 'Save Template'}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Load Template Dialog */}
      {showLoadDialog && (
        <div
          className="fixed inset-0 bg-black/50 dark:bg-black/70 flex items-center justify-center z-50 backdrop-blur-sm"
          onClick={() => setShowLoadDialog(false)}
        >
          <div
            className="bg-card border border-border rounded-lg p-6 max-w-2xl w-full mx-4 max-h-[80vh] overflow-auto shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-semibold mb-4 text-foreground">Load Template</h3>
            {isLoading ? (
              <div className="text-center py-8 text-muted-foreground">Loading templates...</div>
            ) : savedTemplates.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No saved templates found. Create one by clicking "Save as Template"!
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4">
                {savedTemplates.map((template) => (
                  <div
                    key={template.id}
                    className="border border-border bg-card rounded-lg p-3 hover:border-primary hover:shadow-md cursor-pointer transition-all duration-200"
                    onClick={() => handleApplyTemplate(template)}
                  >
                    {template.previewImage && (
                      <img
                        src={template.previewImage}
                        alt={template.name}
                        className="w-full h-32 object-cover rounded mb-2 border border-border"
                      />
                    )}
                    <h4 className="font-medium text-sm text-foreground">{template.name}</h4>
                    <p className="text-xs text-muted-foreground">
                      {template.width} × {template.height}
                    </p>
                  </div>
                ))}
              </div>
            )}
            <div className="flex justify-end mt-6">
              <Button variant="outline" onClick={() => setShowLoadDialog(false)}>
                Close
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notifications */}
      <Toaster />
    </>
  )
}
