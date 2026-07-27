'use server'

import { headers as getHeaders } from 'next/headers'
import { revalidatePath, revalidateTag } from 'next/cache'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { orgMediaTag } from '@/lib/cached-queries'
import { getUserOrganizationIds } from '@/access/utilities'

const MAX_MEDIA_FILE_SIZE = 10 * 1024 * 1024
const ALLOWED_MEDIA_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])

function hasAllowedImageSignature(bytes: Uint8Array, type: string) {
  if (type === 'image/jpeg') {
    return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
  }

  if (type === 'image/png') {
    return (
      bytes.length >= 8 &&
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47 &&
      bytes[4] === 0x0d &&
      bytes[5] === 0x0a &&
      bytes[6] === 0x1a &&
      bytes[7] === 0x0a
    )
  }

  return (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  )
}

function safeFileName(name: string) {
  const baseName = name.split(/[\\/]/).pop() ?? 'image'
  return baseName.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120) || 'image'
}

export type MediaUploadResult = { success: true } | { success: false; message: string }

export async function uploadMedia(formData: FormData): Promise<MediaUploadResult> {
  try {
    const headers = await getHeaders()
    const payload = await getPayload({ config: await config })
    const { user } = await payload.auth({ headers })
    if (!user) return { success: false, message: 'Unauthorized. Please log in.' }

    const file = formData.get('file')
    if (!(file instanceof File) || file.size === 0) {
      return { success: false, message: 'Choose an image file to upload.' }
    }

    if (!ALLOWED_MEDIA_TYPES.has(file.type)) {
      return { success: false, message: 'Only JPG, PNG, and WebP images are accepted.' }
    }

    if (file.size > MAX_MEDIA_FILE_SIZE) {
      return { success: false, message: 'Images must be 10 MB or smaller.' }
    }

    const bytes = new Uint8Array(await file.arrayBuffer())
    if (!hasAllowedImageSignature(bytes, file.type)) {
      return { success: false, message: 'The file content does not match its image type.' }
    }

    const filename = safeFileName(file.name)
    await payload.create({
      collection: 'media',
      data: { alt: filename.replace(/\.[^.]+$/, '') },
      file: {
        data: Buffer.from(bytes),
        name: filename,
        mimetype: file.type,
        size: file.size,
      },
      user,
      overrideAccess: false,
    })

    revalidatePath('/dash/assets')
    const organizationIds = (await getUserOrganizationIds(payload, user)).map(Number)
    organizationIds.forEach((organizationId) => revalidateTag(orgMediaTag(organizationId)))

    return { success: true }
  } catch (error) {
    return {
      success: false,
      message: error instanceof Error ? error.message : 'Failed to upload media.',
    }
  }
}
