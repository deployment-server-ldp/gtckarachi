import type { CollectionConfig } from 'payload'

import { editorsAndAbove, publishedOrStaff } from '../access/roles'
import { slugField } from '../fields/slug'
import { revalidateHooks } from '../hooks/revalidate'

/** Brand families / series. Products belong to a brand. */
export const Brands: CollectionConfig = {
  slug: 'brands',
  labels: { singular: 'Brand / Series', plural: 'Brands & Series' },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'slug', 'order', '_status'],
    group: 'Manufacturing',
  },
  defaultSort: 'order',
  access: {
    read: publishedOrStaff,
    create: editorsAndAbove,
    update: editorsAndAbove,
    delete: editorsAndAbove,
  },
  versions: { maxPerDoc: 20, drafts: true },
  hooks: revalidateHooks,
  fields: [
    { name: 'name', type: 'text', required: true },
    { name: 'description', type: 'textarea' },
    {
      name: 'logo',
      type: 'upload',
      relationTo: 'media',
      admin: { description: 'Upload the original brand artwork. It is displayed unaltered.' },
    },
    slugField({ from: 'name' }),
    { name: 'order', type: 'number', defaultValue: 10, admin: { position: 'sidebar' } },
  ],
}
