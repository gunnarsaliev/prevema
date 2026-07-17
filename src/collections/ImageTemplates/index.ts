import type { CollectionConfig } from 'payload'
import { checkRole, getUserOrganizationIds } from '@/access/utilities'
import { autoSelectOrganization } from '@/hooks/autoSelectOrganization'
import { defaultOrganizationValue } from '@/fields/defaultOrganizationValue'
import { setPublisherOrganization } from '@/hooks/setPublisherOrganization'
import { makeOrgCacheRevalidator } from '@/hooks/revalidateOrgCache'
import { orgTemplatesTag } from '@/lib/cached-queries'

const { afterChange: revalidateCache, afterDelete: revalidateCacheOnDelete } =
  makeOrgCacheRevalidator([orgTemplatesTag])

/**
 * ImageTemplates Collection
 * Stores saved canvas states from the image-generator tool
 * Used for bulk image generation for participants and partners
 */
export const ImageTemplates: CollectionConfig = {
  slug: 'image-templates',
  hooks: {
    beforeValidate: [autoSelectOrganization],
    beforeChange: [setPublisherOrganization],
    afterChange: [revalidateCache],
    afterDelete: [revalidateCacheOnDelete],
  },
  access: {
    admin: ({ req: { user } }) => checkRole(['super-admin', 'admin', 'user'], user),
    create: async ({ req: { user } }) => {
      // Super-admins and admins can create templates for any organization
      if (checkRole(['super-admin', 'admin'], user)) {
        return true
      }

      // Regular users can only create templates for their organizations
      return !!user
    },
    read: async ({ req: { user, payload } }) => {
      // Super-admins and admins can read all templates
      if (checkRole(['super-admin', 'admin'], user)) {
        return true
      }

      // Regular users can read:
      // - Templates from their organizations (including copies of public library templates)
      // - Legacy public templates (isPublic: true)
      // NOTE: Public library templates (isPublicLibrary: true) are ONLY accessible via the library page
      if (!user) return false

      const organizationIds = await getUserOrganizationIds(payload, user)

      return {
        or: [
          // Legacy public templates (accessible to all authenticated users)
          { isPublic: { equals: true } } as any,
          // Templates from user's organizations (includes copied templates)
          {
            and: [
              {
                or: [
                  { isPublic: { equals: false } } as any,
                  { isPublic: { exists: false } } as any,
                ],
              } as any,
              { organization: { in: organizationIds } } as any,
            ],
          } as any,
        ],
      } as any
    },
    update: async ({ req: { user, payload }, id }) => {
      // Super-admins and admins can update any template
      if (checkRole(['super-admin', 'admin'], user)) {
        return true
      }

      if (!user || !id) return false

      const organizationIds = await getUserOrganizationIds(payload, user)

      // If updating a specific template, check if it's a public library template
      if (id) {
        try {
          const template = await payload.findByID({
            collection: 'image-templates',
            id,
          })

          // Public library templates can only be updated by their publisher organization
          if (template?.isPublicLibrary) {
            const publisherOrgId =
              typeof template.publisherOrganization === 'object'
                ? template.publisherOrganization?.id
                : template.publisherOrganization

            // Allow update if user belongs to the publisher organization
            if (publisherOrgId && organizationIds.includes(publisherOrgId)) {
              return true
            }
            // Otherwise deny updates to public library templates
            return false
          }
        } catch {
          // If template not found, fall through to default behavior
        }
      }

      // Regular users can only update templates for their organizations
      if (organizationIds.length > 0) {
        return {
          organization: {
            in: organizationIds,
          },
        }
      }

      return false
    },
    delete: async ({ req: { user, payload }, id }) => {
      // Super-admins and admins can delete any template
      if (checkRole(['super-admin', 'admin'], user)) {
        return true
      }

      if (!user || !id) return false

      const organizationIds = await getUserOrganizationIds(payload, user)

      // If deleting a specific template, check if it's a public library template
      if (id) {
        try {
          const template = await payload.findByID({
            collection: 'image-templates',
            id,
          })

          // Public library templates can only be deleted by their publisher organization
          if (template?.isPublicLibrary) {
            const publisherOrgId =
              typeof template.publisherOrganization === 'object'
                ? template.publisherOrganization?.id
                : template.publisherOrganization

            // Allow delete if user belongs to the publisher organization
            if (publisherOrgId && organizationIds.includes(publisherOrgId)) {
              return true
            }
            // Otherwise deny deletion of public library templates
            return false
          }
        } catch {
          // If template not found, fall through to default behavior
        }
      }

      // Regular users can only delete templates for their organizations
      if (organizationIds.length > 0) {
        return {
          organization: {
            in: organizationIds,
          },
        }
      }

      return false
    },
  },
  admin: {
    useAsTitle: 'name',
    group: 'System',
    defaultColumns: ['name', 'organization', 'isPublic', 'isPremium', 'updatedAt'],
    description: 'Saved canvas templates from the image generator for bulk image creation',
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
      admin: {
        description: 'Template name (e.g., "Business Card - Blue Theme")',
      },
    },
    {
      name: 'organization',
      type: 'relationship',
      relationTo: 'organizations',
      required: false, // Optional for public templates
      defaultValue: defaultOrganizationValue,
      admin: {
        description: 'The organization this template belongs to (leave empty for public templates)',
      },
    },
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
    {
      name: 'isActive',
      type: 'checkbox',
      defaultValue: true,
      admin: {
        description: 'Whether this template is active and can be used',
      },
    },
    {
      name: 'isPublic',
      type: 'checkbox',
      defaultValue: false,
      admin: {
        description: 'Public templates are available to all users across all organizations',
      },
    },
    {
      name: 'isPremium',
      type: 'checkbox',
      defaultValue: false,
      admin: {
        description: 'Premium templates require a premium subscription to use',
      },
    },
    {
      name: 'isPublicLibrary',
      type: 'checkbox',
      defaultValue: false,
      admin: {
        description:
          'Show this template in the public library where other users can browse and copy it',
        position: 'sidebar',
      },
    },
    {
      name: 'publisherOrganization',
      type: 'relationship',
      relationTo: 'organizations',
      required: false,
      admin: {
        description: 'Organization that published this template to the public library (auto-set)',
        position: 'sidebar',
        readOnly: true,
      },
    },
    {
      name: 'copiedFrom',
      type: 'relationship',
      relationTo: 'image-templates',
      required: false,
      admin: {
        description: 'Original public library template this was copied from (auto-set)',
        position: 'sidebar',
        readOnly: true,
      },
    },
    {
      name: 'isCopy',
      type: 'checkbox',
      defaultValue: false,
      admin: {
        description: 'True if this template was copied from the public library (auto-set)',
        position: 'sidebar',
        readOnly: true,
      },
    },
    {
      name: 'width',
      type: 'number',
      required: true,
      admin: {
        description: 'Canvas width in pixels',
      },
    },
    {
      name: 'height',
      type: 'number',
      required: true,
      admin: {
        description: 'Canvas height in pixels',
      },
    },
    {
      name: 'backgroundImage',
      type: 'upload',
      relationTo: 'media',
      admin: {
        description: 'Background image for the template',
      },
    },
    {
      name: 'backgroundColor',
      type: 'text',
      admin: {
        description: 'Background color (hex code or CSS gradient) if no background image is set',
      },
    },
    {
      name: 'elements',
      type: 'json',
      required: true,
      admin: {
        description:
          'Canvas elements array with coordinates, text properties, and image URLs. Saved from image-generator tool.',
      },
    },
    {
      name: 'previewImage',
      type: 'upload',
      relationTo: 'media',
      admin: {
        description: 'Preview thumbnail of the template',
      },
    },
    {
      name: 'participantRole',
      type: 'relationship',
      relationTo: 'participant-roles',
      hasMany: true,
      required: false,
      admin: {
        description: 'Restrict this template to specific participant roles (leave empty for all)',
        position: 'sidebar',
      },
    },
    {
      name: 'partnerType',
      type: 'relationship',
      relationTo: 'partner-types',
      hasMany: true,
      required: false,
      admin: {
        description: 'Restrict this template to specific partner types (leave empty for all)',
        position: 'sidebar',
      },
    },
  ],
}
