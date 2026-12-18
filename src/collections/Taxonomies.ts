import type { CollectionConfig } from 'payload'

import { anyone, editorsAndAbove } from '../access/roles'
import { seoField } from '../fields/seo'
import { slugField } from '../fields/slug'
import { revalidateHooks } from '../hooks/revalidate'

const taxonomy = (slug: 'categories' | 'tags', singular: string, plural: string): CollectionConfig => ({
  slug,
  labels: { singular, plural },
  admin: { useAsTitle: 'name', defaultColumns: ['name', 'slug', 'updatedAt'], group: 'Blog' },
  access: { read: anyone, create: editorsAndAbove, update: editorsAndAbove, delete: editorsAndAbove },
  hooks: revalidateHooks,
  fields: [
    { name: 'name', type: 'text', required: true },
    { name: 'description', type: 'textarea' },
    slugField({ from: 'name' }),
    seoField,
  ],
})

export const Categories = taxonomy('categories', 'Category', 'Categories')
export const Tags = taxonomy('tags', 'Tag', 'Tags')
