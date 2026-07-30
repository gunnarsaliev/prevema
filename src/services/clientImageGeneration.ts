import type { Participant, Partner, ImageTemplate, Media } from '@/payload-types'
import {
  createClientCanvas,
  getCanvasContext,
  canvasToPNGBlob,
  fillCanvas,
  loadClientImage,
  applyTextStyle,
  drawRotatedText,
  drawRotatedImage,
} from '@/utils/clientCanvasUtils'
import { VARIABLE_FIELD_MAPPING, PARTNER_VARIABLE_FIELD_MAPPING } from './variableMapping'

/**
 * Canvas element structure from the image generator
 */
interface CanvasElement {
  id: string
  type: 'image' | 'text' | 'image-variable' | 'text-variable'
  x: number
  y: number
  width?: number
  height?: number
  text?: string
  fontSize?: number
  fontFamily?: string
  fontWeight?: string
  fontStyle?: string
  fill?: string
  imageData?: {
    src: string
    width: number
    height: number
  }
  draggable: boolean
  visible?: boolean
  rotation?: number
  aspectRatio?: number
  variableName?: string
  variableType?: string
  borderRadius?: number
}

/**
 * Result of generating a single image
 */
export interface GeneratedImage {
  participantId: string
  participantName: string
  blob: Blob
  fileName: string
  success: boolean
  error?: string
}

/**
 * Union type for entities that can have images generated
 */
export type ImageEntity = Participant | Partner

/**
 * Progress callback for tracking generation progress
 */
export type ProgressCallback = (current: number, total: number) => void

/**
 * Service for generating personalized images from templates on the client side
 */
export class ClientImageGenerationService {
  /**
   * Generate images for multiple participants or partners
   * @param entities - Array of participant or partner objects
   * @param template - Image template to use
   * @param onProgress - Optional callback to track progress
   * @returns Array of generated image results
   */
  async generateImages(
    entities: ImageEntity[],
    template: ImageTemplate,
    onProgress?: ProgressCallback,
  ): Promise<GeneratedImage[]> {
    // Process entities in parallel with concurrency limit of 5
    const concurrencyLimit = 5
    const results: GeneratedImage[] = []
    let completedCount = 0

    for (let i = 0; i < entities.length; i += concurrencyLimit) {
      const batch = entities.slice(i, i + concurrencyLimit)

      const batchResults = await Promise.allSettled(
        batch.map(async (entity) => {
          try {
            const blob = await this.generateSingleImage(entity, template)
            const fileName = this.generateFileName(entity, template)
            const entityName = this.getEntityName(entity)

            return {
              participantId: String(entity.id),
              participantName: entityName,
              blob,
              fileName,
              success: true,
            } as GeneratedImage
          } catch (error) {
            const entityName = this.getEntityName(entity)
            return {
              participantId: String(entity.id),
              participantName: entityName,
              blob: new Blob(),
              fileName: '',
              success: false,
              error: error instanceof Error ? error.message : 'Unknown error',
            } as GeneratedImage
          }
        }),
      )

      // Extract results from Promise.allSettled
      for (const result of batchResults) {
        if (result.status === 'fulfilled') {
          results.push(result.value)
          completedCount++

          // Call progress callback if provided
          if (onProgress) {
            onProgress(completedCount, entities.length)
          }
        } else {
          // This shouldn't happen since we catch errors above, but handle it anyway
          results.push({
            participantId: 'unknown',
            participantName: 'unknown',
            blob: new Blob(),
            fileName: '',
            success: false,
            error: result.reason instanceof Error ? result.reason.message : 'Unknown error',
          })
          completedCount++

          if (onProgress) {
            onProgress(completedCount, entities.length)
          }
        }
      }
    }

    return results
  }

  /**
   * Generate a single image for one participant or partner
   * @param entity - Participant or Partner object
   * @param template - Image template to use
   * @returns PNG blob of the generated image
   */
  async generateSingleImage(entity: ImageEntity, template: ImageTemplate): Promise<Blob> {
    try {
      return await this.renderCanvas(entity, template)
    } catch (error) {
      console.error(`Error generating image for entity ${entity.id}:`, error)
      throw new Error(
        `Failed to generate image: ${error instanceof Error ? error.message : 'Unknown error'}`,
      )
    }
  }

  /**
   * Render canvas with participant/partner data
   * @param entity - Participant or Partner object
   * @param template - Image template to use
   * @returns PNG blob of the rendered canvas
   */
  private async renderCanvas(entity: ImageEntity, template: ImageTemplate): Promise<Blob> {
    // Create canvas with template dimensions
    const canvas = createClientCanvas(template.width, template.height)
    const ctx = getCanvasContext(canvas)

    // Render background
    await this.renderBackground(canvas, template)

    // Parse elements from template
    const elements = this.parseElements(template.elements)

    // Render elements in order (z-index ordering)
    for (const element of elements) {
      if (element.visible === false) {
        continue
      }

      await this.renderElement(ctx, element, entity)
    }

    // Convert to PNG blob
    return canvasToPNGBlob(canvas)
  }

  /**
   * Render background image or color
   * @param canvas - Canvas to render on
   * @param template - Image template with background settings
   */
  private async renderBackground(
    canvas: HTMLCanvasElement,
    template: ImageTemplate,
  ): Promise<void> {
    const ctx = getCanvasContext(canvas)

    // Check if there's a background image
    if (template.backgroundImage) {
      try {
        const backgroundImageUrl = this.getMediaUrl(template.backgroundImage)

        if (backgroundImageUrl) {
          const image = await loadClientImage(backgroundImageUrl)

          // Apply object-cover behavior (match frontend canvas editor)
          const imgAspect = image.width / image.height
          const canvasAspect = template.width / template.height

          let drawWidth: number
          let drawHeight: number
          let offsetX: number
          let offsetY: number

          if (imgAspect > canvasAspect) {
            // Image is wider than canvas - fit height, crop width
            drawHeight = template.height
            drawWidth = drawHeight * imgAspect
            offsetX = (template.width - drawWidth) / 2
            offsetY = 0
          } else {
            // Image is taller than canvas - fit width, crop height
            drawWidth = template.width
            drawHeight = drawWidth / imgAspect
            offsetX = 0
            offsetY = (template.height - drawHeight) / 2
          }

          ctx.drawImage(image, offsetX, offsetY, drawWidth, drawHeight)
          return
        }
      } catch (error) {
        console.error('Error loading background image:', error)
        // Fall through to background color
      }
    }

    // Use background color if no image or image failed to load
    if (template.backgroundColor) {
      fillCanvas(canvas, template.backgroundColor)
    } else {
      // Default to white background
      fillCanvas(canvas, '#ffffff')
    }
  }

  /**
   * Render a single element on the canvas
   * @param ctx - Canvas rendering context
   * @param element - Canvas element to render
   * @param entity - Participant or Partner data for variable substitution
   */
  private async renderElement(
    ctx: CanvasRenderingContext2D,
    element: CanvasElement,
    entity: ImageEntity,
  ): Promise<void> {
    switch (element.type) {
      case 'text':
        this.renderTextElement(ctx, element)
        break
      case 'text-variable':
        await this.renderTextVariableElement(ctx, element, entity)
        break
      case 'image':
        await this.renderImageElement(ctx, element)
        break
      case 'image-variable':
        await this.renderImageVariableElement(ctx, element, entity)
        break
    }
  }

  /**
   * Render a static text element
   * @param ctx - Canvas rendering context
   * @param element - Text element to render
   */
  private renderTextElement(ctx: CanvasRenderingContext2D, element: CanvasElement): void {
    if (!element.text) return

    // Apply text styling
    applyTextStyle(ctx, {
      fontSize: element.fontSize,
      fontFamily: element.fontFamily,
      fontWeight: element.fontWeight,
      fontStyle: element.fontStyle,
      fill: element.fill,
    })

    // Draw text with rotation
    drawRotatedText(ctx, element.text, element.x, element.y, element.rotation || 0)
  }

  /**
   * Render a text variable element with participant/partner data
   * @param ctx - Canvas rendering context
   * @param element - Text variable element to render
   * @param entity - Participant or Partner data
   */
  private async renderTextVariableElement(
    ctx: CanvasRenderingContext2D,
    element: CanvasElement,
    entity: ImageEntity,
  ): Promise<void> {
    if (!element.variableType) return

    // Get entity field value
    const value = this.getFieldValue(element.variableType, entity)

    // Apply text styling
    applyTextStyle(ctx, {
      fontSize: element.fontSize,
      fontFamily: element.fontFamily,
      fontWeight: element.fontWeight,
      fontStyle: element.fontStyle,
      fill: element.fill,
    })

    // Text variables are centered in the canvas editor, so we need to match that behavior
    // Calculate center position of the element box
    const centerX = element.x + (element.width || 200) / 2
    const centerY = element.y + (element.height || 40) / 2

    // Save context to restore after alignment changes
    ctx.save()

    // Set text alignment to center (matches canvas editor)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'

    // Draw text centered with rotation
    if (element.rotation) {
      ctx.translate(centerX, centerY)
      ctx.rotate((element.rotation * Math.PI) / 180)
      ctx.fillText(value, 0, 0)
    } else {
      ctx.fillText(value, centerX, centerY)
    }

    ctx.restore()
  }

  /**
   * Render a static image element
   * @param ctx - Canvas rendering context
   * @param element - Image element to render
   */
  private async renderImageElement(
    ctx: CanvasRenderingContext2D,
    element: CanvasElement,
  ): Promise<void> {
    if (!element.imageData?.src) return

    try {
      // Convert relative URLs to absolute URLs
      let imageUrl = element.imageData.src
      if (imageUrl.startsWith('/')) {
        const baseUrl = window.location.origin
        imageUrl = `${baseUrl}${imageUrl}`
      }

      const image = await loadClientImage(imageUrl)

      const width = element.width || element.imageData.width
      const height = element.height || element.imageData.height

      // Draw image with rotation and border radius
      drawRotatedImage(
        ctx,
        image,
        element.x,
        element.y,
        width,
        height,
        element.rotation || 0,
        element.borderRadius || 0,
      )
    } catch (error) {
      console.error(`Error loading image from ${element.imageData.src}:`, error)
      // Skip this element if image fails to load
    }
  }

  /**
   * Render an image variable element with participant/partner data
   * @param ctx - Canvas rendering context
   * @param element - Image variable element to render
   * @param entity - Participant or Partner data
   */
  private async renderImageVariableElement(
    ctx: CanvasRenderingContext2D,
    element: CanvasElement,
    entity: ImageEntity,
  ): Promise<void> {
    if (!element.variableType) return

    // Get entity image URL
    const imageUrl = await this.getImageUrl(element.variableType, entity)

    if (!imageUrl) {
      // Skip if no image URL available
      return
    }

    try {
      const image = await loadClientImage(imageUrl)

      // Use the element's specified dimensions (matches the placeholder box in editor)
      const targetWidth = element.width || 150
      const targetHeight = element.height || 100

      // Apply object-contain behavior: show entire image within bounds
      const imgAspect = image.width / image.height
      const targetAspect = targetWidth / targetHeight

      let drawWidth: number
      let drawHeight: number
      let offsetX: number
      let offsetY: number

      if (imgAspect > targetAspect) {
        // Image is wider - fit to width, add padding top/bottom
        drawWidth = targetWidth
        drawHeight = targetWidth / imgAspect
        offsetX = element.x
        offsetY = element.y + (targetHeight - drawHeight) / 2
      } else {
        // Image is taller - fit to height, add padding left/right
        drawWidth = targetHeight * imgAspect
        drawHeight = targetHeight
        offsetX = element.x + (targetWidth - drawWidth) / 2
        offsetY = element.y
      }

      // Draw the image centered within the element bounds
      ctx.save()

      // Handle rotation if specified
      if (element.rotation) {
        const centerX = element.x + targetWidth / 2
        const centerY = element.y + targetHeight / 2
        ctx.translate(centerX, centerY)
        ctx.rotate((element.rotation * Math.PI) / 180)
        ctx.translate(-centerX, -centerY)
      }

      // Apply border radius clipping if specified
      if (element.borderRadius && element.borderRadius > 0) {
        const radius = Math.min(element.borderRadius, targetWidth / 2, targetHeight / 2)
        ctx.beginPath()
        ctx.moveTo(element.x + radius, element.y)
        ctx.lineTo(element.x + targetWidth - radius, element.y)
        ctx.quadraticCurveTo(
          element.x + targetWidth,
          element.y,
          element.x + targetWidth,
          element.y + radius,
        )
        ctx.lineTo(element.x + targetWidth, element.y + targetHeight - radius)
        ctx.quadraticCurveTo(
          element.x + targetWidth,
          element.y + targetHeight,
          element.x + targetWidth - radius,
          element.y + targetHeight,
        )
        ctx.lineTo(element.x + radius, element.y + targetHeight)
        ctx.quadraticCurveTo(
          element.x,
          element.y + targetHeight,
          element.x,
          element.y + targetHeight - radius,
        )
        ctx.lineTo(element.x, element.y + radius)
        ctx.quadraticCurveTo(element.x, element.y, element.x + radius, element.y)
        ctx.closePath()
        ctx.clip()
      }

      // Draw the entire image, scaled to fit within bounds
      ctx.drawImage(image, offsetX, offsetY, drawWidth, drawHeight)

      ctx.restore()
    } catch (error) {
      console.error(`Error loading participant image from ${imageUrl}:`, error)
      // Skip this element if image fails to load
    }
  }

  /**
   * Determine whether an entity is a Partner (as opposed to a Participant)
   * @param entity - Participant or Partner object
   * @returns True if the entity is a Partner
   */
  private isPartner(entity: ImageEntity): entity is Partner {
    return 'partnerType' in entity
  }

  /**
   * Resolve the field name for a variable type, taking entity-specific
   * field mapping overrides (e.g. Partners) into account
   * @param variableType - The variable type (e.g., "COMPANY_LOGO")
   * @param entity - The participant or partner object
   * @returns The resolved field name, or undefined if not mapped
   */
  private resolveFieldName(variableType: string, entity: ImageEntity): string | undefined {
    if (this.isPartner(entity) && PARTNER_VARIABLE_FIELD_MAPPING[variableType]) {
      return PARTNER_VARIABLE_FIELD_MAPPING[variableType]
    }
    return VARIABLE_FIELD_MAPPING[variableType]
  }

  /**
   * Get entity field value by variable type for text variables
   * @param variableType - The variable type (e.g., "NAME", "EMAIL")
   * @param entity - The participant or partner object
   * @returns The field value as a string, or empty string if not found
   */
  private getFieldValue(variableType: string, entity: ImageEntity): string {
    const fieldName = this.resolveFieldName(variableType, entity)

    if (!fieldName) {
      return ''
    }

    const value = entity[fieldName as keyof ImageEntity]

    // Handle null/undefined values
    if (value === null || value === undefined) {
      return ''
    }

    // Convert to string
    return String(value)
  }

  /**
   * Resolve a Media document's URL from its raw ID.
   * Used as a fallback when an upload relationship comes back unpopulated
   * (e.g. the entity was fetched with insufficient `depth`).
   * @param mediaId - The Media document ID
   * @returns The media URL, or null if it could not be resolved
   */
  private async resolveMediaUrlById(mediaId: number): Promise<string | null> {
    try {
      const response = await fetch(`/api/media/${mediaId}`, { credentials: 'include' })
      if (!response.ok) return null
      const media = (await response.json()) as Media
      return media?.url || null
    } catch (error) {
      console.error(`Error resolving media ${mediaId}:`, error)
      return null
    }
  }

  /**
   * Get entity image URL by variable type for image variables
   * Converts relative URLs to absolute URLs for client-side image loading
   * @param variableType - The variable type (e.g., "PROFILE_IMAGE", "COMPANY_LOGO")
   * @param entity - The participant or partner object
   * @returns The absolute image URL as a string, or null if not found
   */
  private async getImageUrl(variableType: string, entity: ImageEntity): Promise<string | null> {
    const fieldName = this.resolveFieldName(variableType, entity)

    if (!fieldName) {
      return null
    }

    const valuesToTry: unknown[] = [entity[fieldName as keyof ImageEntity]]

    // Partners store the company logo in two separate fields: an upload
    // relationship (`companyLogo`) and a plain-string URL (`companyLogoUrl`).
    // Try both so the image renders regardless of which one was filled in.
    // NOTE: participants also have `companyLogoUrl` (a string URL field), so
    // this fallback must be gated to partners only to avoid a double-push.
    if (variableType === 'COMPANY_LOGO' && this.isPartner(entity)) {
      const partner = entity as Partner
      if (partner.companyLogo) valuesToTry.push(partner.companyLogo)
      if (partner.companyLogoUrl) valuesToTry.push(partner.companyLogoUrl)
    }

    let url: string | null = null

    for (const value of valuesToTry) {
      if (value === null || value === undefined) continue

      if (typeof value === 'object' && 'url' in (value as object)) {
        url = (value as Media).url || null
      } else if (typeof value === 'string' && value.length > 0) {
        url = value
      } else if (typeof value === 'number') {
        // The relationship wasn't populated (e.g. missing/insufficient `depth`
        // on the API request that supplied this entity) — only the raw media
        // ID is available. Resolve it directly so the image still renders.
        url = await this.resolveMediaUrlById(value)
      }

      if (url) break
    }

    if (!url) {
      console.debug(
        `[ImageGeneration] No image URL for variable "${variableType}" ` +
          `(field "${fieldName}") on entity ${entity.id} — field is empty or unpopulated; skipping element.`,
      )
      return null
    }

    // Convert relative URLs to absolute URLs
    if (url.startsWith('/')) {
      const baseUrl = window.location.origin
      return `${baseUrl}${url}`
    }

    return url
  }

  /**
   * Parse elements from template JSON
   * @param elements - Elements from template (can be various types)
   * @returns Array of canvas elements
   */
  private parseElements(
    elements: string | number | boolean | null | { [k: string]: unknown } | unknown[],
  ): CanvasElement[] {
    // Handle array (already parsed)
    if (Array.isArray(elements)) {
      return elements as CanvasElement[]
    }

    // Handle string (needs JSON parsing)
    if (typeof elements === 'string') {
      try {
        const parsed = JSON.parse(elements)
        if (Array.isArray(parsed)) {
          return parsed as CanvasElement[]
        }
      } catch (error) {
        console.error('Error parsing elements JSON:', error)
      }
    }

    // Handle object with numeric keys (Payload JSON field can return this format)
    // Example: { "0": {...}, "1": {...} } should become [{...}, {...}]
    if (elements && typeof elements === 'object' && !Array.isArray(elements)) {
      const keys = Object.keys(elements)

      // Check if all keys are numeric (0, 1, 2, etc.)
      const allNumeric = keys.every((key) => /^\d+$/.test(key))

      if (allNumeric && keys.length > 0) {
        // Convert object with numeric keys to array
        const sorted = keys.map((key) => parseInt(key, 10)).sort((a, b) => a - b)

        return sorted.map((index) => (elements as any)[String(index)]) as CanvasElement[]
      }
    }

    return []
  }

  /**
   * Get URL from Media object or string
   * Converts relative URLs to absolute URLs for client-side image loading
   * @param media - Media object, string URL, or number (ID)
   * @returns Absolute URL string or null
   */
  private getMediaUrl(media: number | null | Media | string): string | null {
    if (!media) return null

    let url: string | null = null

    // Handle Media object
    if (typeof media === 'object' && 'url' in media) {
      url = media.url || null
    }
    // Handle string URL (from API response)
    else if (typeof media === 'string') {
      url = media
    }

    if (!url) return null

    // If URL is relative, convert to absolute URL
    if (url.startsWith('/')) {
      const baseUrl = window.location.origin
      return `${baseUrl}${url}`
    }

    return url
  }

  /**
   * Get entity name (works for both participants and partners)
   * @param entity - Participant or Partner object
   * @returns Entity name string
   */
  private getEntityName(entity: ImageEntity): string {
    // Partners use 'companyName', Participants use 'name'
    if ('companyName' in entity && entity.companyName) {
      return entity.companyName
    }
    if ('name' in entity && entity.name) {
      return entity.name
    }
    return 'unknown'
  }

  /**
   * Generate filename for an entity's image
   * @param entity - Participant or Partner object
   * @param template - Image template
   * @returns Filename string
   */
  private generateFileName(entity: ImageEntity, template: ImageTemplate): string {
    const timestamp = Date.now()
    const entityName = this.getEntityName(entity)
    const sanitizedEntityName = this.sanitizeFilename(entityName)
    const sanitizedTemplateName = this.sanitizeFilename(template.name)

    return `${sanitizedEntityName}-${sanitizedTemplateName}-${timestamp}.png`
  }

  /**
   * Sanitize a string for use in filenames
   * @param name - String to sanitize
   * @returns Sanitized string
   */
  private sanitizeFilename(name: string): string {
    return name
      .replace(/[^a-zA-Z0-9-_]/g, '-') // Replace special chars with dash
      .replace(/-+/g, '-') // Replace multiple dashes with single dash
      .replace(/^-|-$/g, '') // Remove leading/trailing dashes
      .toLowerCase()
  }
}
