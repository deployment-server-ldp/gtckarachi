import type { CollectionConfig } from 'payload'
import { ValidationError } from 'payload'

import { adminsOnly, isEditor } from '../access/roles'
import { redirectEndpoints } from '../endpoints/redirects'
import { REDIRECT_TYPES, normalizeFromPath, normalizeToUrl, redirectKey } from '../lib/redirectUtils'

/**
 * Redirect Manager. Active redirects are applied by the request proxy (src/proxy.ts)
 * before any page renders. Supports CSV import/export for old-site migrations.
 */
export const Redirects: CollectionConfig = {
  slug: 'redirects',
  labels: { singular: 'Redirect', plural: 'Redirect Manager' },
  admin: {
    useAsTitle: 'from',
    defaultColumns: ['from', 'to', 'type', 'active', 'updatedAt'],
    group: 'SEO',
    listSearchableFields: ['from', 'to', 'notes'],
    components: {
      beforeListTable: ['@/admin/RedirectTools#RedirectTools'],
    },
    description:
      'Map old URLs to new URLs. Use 301 for permanent moves (preserves search equity). Changes apply within about 30 seconds.',
  },
  access: {
    read: ({ req }) => isEditor(req.user),
    create: adminsOnly,
    update: adminsOnly,
    delete: adminsOnly,
  },
  endpoints: redirectEndpoints,
  hooks: {
    beforeValidate: [
      async ({ data, req, originalDoc }) => {
        if (!data) return data
        if (typeof data.from === 'string') data.from = normalizeFromPath(data.from)
        if (typeof data.to === 'string') data.to = normalizeToUrl(data.to)
        const from = data.from ?? originalDoc?.from
        const to = data.to ?? originalDoc?.to
        if (!from || !to) return data

        const errors: { path: string; message: string }[] = []
        if (from.startsWith('/admin') || from.startsWith('/api') || from.startsWith('/_next')) {
          errors.push({ path: 'from', message: 'System paths (/admin, /api, /_next) cannot be redirected.' })
        }
        if (!/^https?:\/\//i.test(to) && redirectKey(from) === redirectKey(to)) {
          errors.push({ path: 'to', message: 'A URL cannot redirect to itself.' })
        }

        // Duplicate detection (trailing slash and case are ignored).
        const key = redirectKey(from)
        const existing = await req.payload.find({
          collection: 'redirects',
          where: { fromKey: { equals: key }, ...(originalDoc?.id ? { id: { not_equals: originalDoc.id } } : {}) },
          limit: 1,
          depth: 0,
          req,
        })
        if (existing.totalDocs > 0) {
          errors.push({ path: 'from', message: `A redirect for "${from}" already exists.` })
        }

        // Loop detection: does the destination already redirect back here?
        if (!/^https?:\/\//i.test(to)) {
          const back = await req.payload.find({
            collection: 'redirects',
            where: { fromKey: { equals: redirectKey(to) }, active: { equals: true } },
            limit: 1,
            depth: 0,
            req,
          })
          const target = back.docs[0] as { to?: string } | undefined
          if (target?.to && redirectKey(target.to) === key) {
            errors.push({ path: 'to', message: 'This would create a redirect loop.' })
          }
        }
        if (errors.length) throw new ValidationError({ errors })
        data.fromKey = key
        return data
      },
    ],
  },
  fields: [
    {
      name: 'from',
      label: 'Old URL (path)',
      type: 'text',
      required: true,
      admin: { description: 'e.g. /old-page.html or https://old-domain.com/old-page (the domain is removed).' },
    },
    {
      name: 'to',
      label: 'New URL',
      type: 'text',
      required: true,
      admin: { description: 'A path on this site such as /about-us/, or a full https:// URL.' },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'type',
          label: 'Redirect type',
          type: 'select',
          required: true,
          defaultValue: '301',
          options: REDIRECT_TYPES.map((t) => ({
            value: t,
            label:
              t === '301'
                ? '301 — Permanent'
                : t === '302'
                  ? '302 — Temporary'
                  : t === '307'
                    ? '307 — Temporary (keep method)'
                    : '308 — Permanent (keep method)',
          })),
          admin: { width: '50%' },
        },
        { name: 'active', type: 'checkbox', defaultValue: true, admin: { width: '50%' } },
      ],
    },
    { name: 'notes', type: 'textarea' },
    {
      name: 'fromKey',
      type: 'text',
      index: true,
      unique: true,
      admin: { hidden: true },
    },
  ],
}
