import type { CollectionConfig } from 'payload'

import { organizationOwnerFieldAccess } from '@/access/organizationOwnerFieldAccess'
import { checkRole, getUserOrganizationIds } from '@/access/utilities'
import { validateEmailConfig } from '@/services/emailValidation'
import { formatSlugHook } from '@/utils/formatSlug'
import { createOwnerMember } from './hooks/createOwnerMember'

export const Organizations: CollectionConfig = {
  slug: 'organizations',
  access: {
    admin: ({ req: { user } }) => checkRole(['super-admin', 'admin', 'user'], user),
    create: ({ req: { user } }) => {
      // All authenticated users can create organizations
      // Organization-level limits (seats) are managed via Subscriptions collection
      return !!user
    },
    read: async ({ req: { user, payload } }) => {
      // Super-admins and admins can read all organizations
      if (checkRole(['super-admin', 'admin'], user)) {
        return true
      }

      // Regular users can only read organizations they are members of
      if (!user) return false

      // Get organization IDs from members collection
      const organizationIds = await getUserOrganizationIds(payload, user)

      // Fallback: Also get organizations where user is the owner
      // This ensures visibility even if members table doesn't exist yet or member records are missing
      let ownedOrganizations: (number | string)[] = []
      try {
        const orgs = await payload.find({
          collection: 'organizations',
          where: {
            owner: {
              equals: user.id,
            },
          },
          depth: 0,
          limit: 1000,
        })
        ownedOrganizations = orgs.docs.map((org) => org.id)
      } catch (error) {
        console.error('Error fetching owned organizations:', error)
      }

      // Combine organization IDs from both sources (members + owner)
      const allOrganizationIds = [...new Set([...organizationIds, ...ownedOrganizations])]

      if (allOrganizationIds.length > 0) {
        return {
          id: {
            in: allOrganizationIds,
          },
        }
      }

      // Allow authenticated users to access the collection even if they have no organizations yet
      // This enables creating their first organization
      return {
        id: {
          in: [], // Empty array - shows collection UI but no results
        },
      }
    },
    update: async ({ req: { user, payload } }) => {
      // Organization owners can update their own organizations
      if (!user) return false

      // Super-admins and admins can update any organization
      if (checkRole(['super-admin', 'admin'], user)) {
        return true
      }

      // Get organization IDs from members collection
      const ownedOrganizationIds = await getUserOrganizationIds(payload, user, 'owner')

      // Also get organizations where user is the direct owner
      // This ensures users can update their org even if member records don't exist yet
      let directlyOwnedOrganizations: (number | string)[] = []
      try {
        const orgs = await payload.find({
          collection: 'organizations',
          where: {
            owner: {
              equals: user.id,
            },
          },
          depth: 0,
          limit: 1000,
        })
        directlyOwnedOrganizations = orgs.docs.map((org) => org.id)
      } catch (error) {
        console.error('Error fetching directly owned organizations:', error)
      }

      // Combine organization IDs from both sources
      const allOwnedOrganizationIds = [
        ...new Set([...ownedOrganizationIds, ...directlyOwnedOrganizations]),
      ]

      if (allOwnedOrganizationIds.length > 0) {
        return {
          id: {
            in: allOwnedOrganizationIds,
          },
        }
      }

      return false
    },
    delete: async ({ req: { user, payload } }) => {
      // Only super-admins can delete any organization
      if (checkRole(['super-admin'], user)) {
        return true
      }

      // Organization owners (with 'user' role) can delete their own organizations
      if (!user) return false

      const ownedOrganizationIds = await getUserOrganizationIds(payload, user, 'owner')

      if (ownedOrganizationIds.length > 0) {
        return {
          id: {
            in: ownedOrganizationIds,
          },
        }
      }

      return false
    },
  },
  admin: {
    useAsTitle: 'name',
    group: 'Event Planning',
    defaultColumns: ['name', 'owner'],
  },
  hooks: {
    beforeValidate: [
      ({ data, req, operation }) => {
        if (!data) return data

        // Automatically set owner to current user on create
        if (operation === 'create' && req.user) {
          data.owner = req.user.id
        }

        // Validate email configuration if provided
        if (data.emailConfig) {
          const validation = validateEmailConfig(data.emailConfig)
          if (!validation.valid) {
            throw new Error(
              `Email configuration validation failed:\n${validation.errors.join('\n')}`,
            )
          }
        }

        return data
      },
    ],
    afterChange: [createOwnerMember],
    beforeDelete: [
      async ({ req, id }) => {
        const { payload } = req

        console.log(`🗑️  Deleting organization ${id} and all related data...`)

        try {
          // Helper function to delete all docs from a collection related to this org
          const deleteRelatedDocs = async (collectionSlug: string, label: string) => {
            const docs = await payload.find({
              collection: collectionSlug as any,
              where: {
                organization: {
                  equals: id,
                },
              },
              limit: 1000,
              req,
            })

            if (docs.docs.length > 0) {
              for (const doc of docs.docs) {
                await payload.delete({
                  collection: collectionSlug as any,
                  id: doc.id,
                  overrideAccess: true,
                  req,
                })
              }
              console.log(`  ✅ Deleted ${docs.docs.length} ${label}`)
            }
          }

          // 1. Delete all members (bypass "last owner" check with context flag)
          try {
            const members = await payload.find({
              collection: 'members',
              where: {
                organization: {
                  equals: id,
                },
              },
              limit: 1000,
              req,
            })

            if (members.docs.length > 0) {
              for (const member of members.docs) {
                await payload.delete({
                  collection: 'members',
                  id: member.id,
                  overrideAccess: true,
                  context: {
                    deletingOrganization: true, // Signal to skip "last owner" check
                  },
                  req,
                })
              }
              console.log(`  ✅ Deleted ${members.docs.length} members`)
            }
          } catch (err) {
            console.error(
              `  ❌ Error deleting members: ${err instanceof Error ? err.message : 'Unknown error'}`,
            )
            throw err // Re-throw to abort the entire deletion
          }

          // 2. Delete subscription
          try {
            const subscriptions = await payload.find({
              collection: 'subscriptions',
              where: {
                organization: {
                  equals: id,
                },
              },
              limit: 1,
              req,
            })

            if (subscriptions.docs.length > 0) {
              await payload.delete({
                collection: 'subscriptions',
                id: subscriptions.docs[0].id,
                overrideAccess: true,
                req,
              })
              console.log(`  ✅ Deleted subscription`)
            }
          } catch (err) {
            console.error(
              `  ❌ Error deleting subscription: ${err instanceof Error ? err.message : 'Unknown error'}`,
            )
            throw err // Re-throw to abort the entire deletion
          }

          // 3. Delete invitations (their organization_id is NOT NULL and ON DELETE SET NULL, so they must be removed before the org can be deleted)
          try {
            const invitations = await payload.find({
              collection: 'invitations',
              where: {
                organization: {
                  equals: id,
                },
              },
              limit: 1000,
              req,
            })

            for (const invitation of invitations.docs) {
              await payload.delete({
                collection: 'invitations',
                id: invitation.id,
                overrideAccess: true,
                req,
              })
            }
            if (invitations.docs.length > 0) {
              console.log(`  ✅ Deleted ${invitations.docs.length} invitations`)
            }
          } catch (err) {
            console.error(
              `  ❌ Error deleting invitations: ${err instanceof Error ? err.message : 'Unknown error'}`,
            )
            throw err // Re-throw to abort the entire deletion
          }

          // 4. Delete all organization-scoped data
          // Wrap each in try/catch to handle collections that don't exist
          const collections = [
            { slug: 'participants', label: 'participants' },
            { slug: 'partners', label: 'partners' },
            { slug: 'events', label: 'events' },
            { slug: 'email-logs', label: 'email logs' },
            { slug: 'email-templates', label: 'email templates' },
            { slug: 'image-templates', label: 'image templates' },
            { slug: 'participant-roles', label: 'participant roles' },
            { slug: 'partner-types', label: 'partner types' },
            { slug: 'partner-tiers', label: 'partner tiers' },
          ]

          for (const { slug, label } of collections) {
            try {
              await deleteRelatedDocs(slug, label)
            } catch (err) {
              // Only ignore "collection not found" type errors
              const errMsg = err instanceof Error ? err.message.toLowerCase() : ''
              const isCollectionNotFound =
                errMsg.includes('no collection found') ||
                errMsg.includes('collection with slug') ||
                errMsg.includes('does not exist')

              if (isCollectionNotFound) {
                console.log(`  ⏭️  Skipping ${label} - collection does not exist`)
              } else {
                // Re-throw all other errors (including transaction errors)
                console.error(
                  `  ❌ Error deleting ${label}: ${err instanceof Error ? err.message : 'Unknown error'}`,
                )
                throw err
              }
            }
          }

          console.log(`✅ Successfully cleaned up all data for organization ${id}`)
        } catch (error) {
          console.error(`❌ Error cleaning up organization ${id}:`, error)
          throw new Error(
            `Failed to delete organization: ${error instanceof Error ? error.message : 'Unknown error'}`,
          )
        }
      },
    ],
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
    },
    {
      name: 'slug',
      type: 'text',
      unique: true,
      hooks: {
        beforeValidate: [formatSlugHook('name')],
      },
      admin: {
        readOnly: true,
        position: 'sidebar',
      },
    },
    {
      name: 'owner',
      type: 'relationship',
      relationTo: 'users',
      required: true,
      defaultValue: ({ user }) => user?.id,
      admin: {
        description: 'The primary owner of this organization (cannot be changed)',
        readOnly: true,
      },
    },
    {
      name: 'emailConfig',
      type: 'group',
      label: 'Custom Email Configuration',
      access: {
        read: organizationOwnerFieldAccess,
        update: organizationOwnerFieldAccess,
      },
      admin: {
        description: 'Configure custom Resend settings for this organization',
        position: 'sidebar',
      },
      fields: [
        {
          name: 'isActive',
          type: 'checkbox',
          defaultValue: false,
          admin: {
            description: 'Enable custom email configuration for this organization',
          },
        },
        {
          name: 'resendApiKey',
          type: 'text',
          admin: {
            description: 'Custom Resend API key (starts with re_). Leave empty to use default.',
            condition: (data, siblingData) => siblingData?.isActive,
            components: {
              Field: {
                path: '@/collections/Organizations/components#EncryptedField',
                clientProps: {
                  placeholder: 're_••••••••••••••',
                },
              },
            },
          },
          validate: (value: string | null | undefined): true | string => {
            if (!value || value.trim() === '') return true // Optional field

            // Validate format if provided
            if (!value.startsWith('re_')) {
              return 'API key must start with "re_"'
            }

            if (value.length < 13) {
              return 'API key is too short'
            }

            const validPattern = /^re_[a-zA-Z0-9_]+$/
            if (!validPattern.test(value)) {
              return 'API key contains invalid characters'
            }

            return true
          },
        },
        {
          name: 'senderName',
          type: 'text',
          admin: {
            description: 'From name for emails sent by this organization',
            condition: (data, siblingData) => siblingData?.isActive,
          },
        },
        {
          name: 'fromEmail',
          type: 'email',
          admin: {
            description: 'From email address for this organization',
            condition: (data, siblingData) => siblingData?.isActive,
          },
        },
        {
          name: 'replyToEmail',
          type: 'email',
          admin: {
            description: 'Reply-to email address',
            condition: (data, siblingData) => siblingData?.isActive,
          },
        },
        {
          name: 'emailConfigStatus',
          type: 'ui',
          admin: {
            components: {
              Field: '@/collections/Organizations/components#EmailConfigStatus',
            },
          },
        },
      ],
    },
  ],
}
