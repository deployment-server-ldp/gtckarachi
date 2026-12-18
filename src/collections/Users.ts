import type { CollectionConfig } from 'payload'
import { APIError } from 'payload'

import { ROLES, isAdmin, isSuperAdmin, roleOf } from '../access/roles'

export const Users: CollectionConfig = {
  slug: 'users',
  labels: { singular: 'User', plural: 'Users & Authors' },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'email', 'role', 'updatedAt'],
    group: 'Administration',
  },
  auth: {
    tokenExpiration: 60 * 60 * 8, // 8 hours
    maxLoginAttempts: 5,
    lockTime: 15 * 60 * 1000, // 15 minutes
    useAPIKey: false,
    cookies: {
      sameSite: 'Lax',
      secure: process.env.NODE_ENV === 'production',
    },
  },
  access: {
    // Staff can read the team list (for author selection); visitors cannot.
    read: ({ req }) => Boolean(req.user),
    create: ({ req }) => isAdmin(req.user),
    update: ({ req, id }) => {
      if (isAdmin(req.user)) return true
      return Boolean(req.user && req.user.id === id)
    },
    delete: ({ req }) => isAdmin(req.user),
    admin: ({ req }) => Boolean(roleOf(req.user)),
    unlock: ({ req }) => isAdmin(req.user),
  },
  hooks: {
    beforeChange: [
      async ({ req, data, operation, originalDoc }) => {
        // The very first account becomes the Super Admin.
        if (operation === 'create') {
          const { totalDocs } = await req.payload.count({ collection: 'users', req })
          if (totalDocs === 0) {
            data.role = 'super-admin'
            return data
          }
        }
        const nextRole = data.role ?? originalDoc?.role
        const prevRole = originalDoc?.role
        const touchesSuperAdmin = nextRole === 'super-admin' || prevRole === 'super-admin'
        if (req.user && touchesSuperAdmin && nextRole !== prevRole && !isSuperAdmin(req.user)) {
          throw new APIError('Only a Super Admin can grant or remove the Super Admin role.', 403)
        }
        return data
      },
    ],
    beforeDelete: [
      async ({ req, id }) => {
        const target = await req.payload.findByID({ collection: 'users', id, req, depth: 0 })
        if (target?.role === 'super-admin' && !isSuperAdmin(req.user)) {
          throw new APIError('Only a Super Admin can delete a Super Admin.', 403)
        }
      },
    ],
  },
  fields: [
    { name: 'name', type: 'text', required: true },
    {
      name: 'role',
      type: 'select',
      required: true,
      defaultValue: 'author',
      saveToJWT: true,
      options: ROLES.map((r) => ({
        value: r,
        label: r.replace('-', ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
      })),
      access: {
        update: ({ req }) => isAdmin(req.user),
      },
      admin: {
        position: 'sidebar',
        description:
          'Super Admin: everything incl. users. Administrator: all content, settings, redirects, inquiries. Editor: all content and publishing. Author: own blog posts as drafts.',
      },
    },
    {
      name: 'jobTitle',
      type: 'text',
      admin: { description: 'Shown on articles when this user is listed as an author.' },
    },
    { name: 'bio', type: 'textarea' },
    { name: 'avatar', type: 'upload', relationTo: 'media' },
  ],
}
