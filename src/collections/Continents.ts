import type { CollectionConfig } from 'payload'

import { editorsAndAbove, publishedOrStaff } from '../access/roles'
import { basicEditor } from '../fields/richText'
import { seoField } from '../fields/seo'
import { slugField } from '../fields/slug'
import { revalidateHooks } from '../hooks/revalidate'
import { draftVersions, previewFor } from './shared'

export const MAP_REGIONS = [
  { label: 'Asia', value: 'asia' },
  { label: 'Europe', value: 'europe' },
  { label: 'Africa', value: 'africa' },
  { label: 'North America', value: 'north-america' },
  { label: 'South America', value: 'south-america' },
  { label: 'Oceania', value: 'oceania' },
  { label: 'Antarctica', value: 'antarctica' },
]

/** /global-exports/{slug}/ */
export const Continents: CollectionConfig = {
  slug: 'continents',
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'slug', 'order', '_status'],
    group: 'Global Export',
    preview: previewFor('continents'),
  },
  defaultSort: 'order',
  access: {
    read: publishedOrStaff,
    create: editorsAndAbove,
    update: editorsAndAbove,
    delete: editorsAndAbove,
  },
  versions: draftVersions,
  hooks: revalidateHooks,
  fields: [
    { name: 'name', type: 'text', required: true },
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Content',
          fields: [
            { name: 'description', type: 'textarea', required: true, admin: { description: 'Used in menus, cards and as the page introduction.' } },
            { name: 'featuredImage', type: 'upload', relationTo: 'media' },
            { name: 'content', type: 'richText', editor: basicEditor },
            {
              name: 'countries',
              type: 'join',
              collection: 'countries',
              on: 'continent',
              admin: { description: 'Countries are added from the Countries collection.' },
            },
          ],
        },
        { label: 'SEO', fields: [seoField] },
      ],
    },
    slugField({ from: 'name' }),
    {
      name: 'mapRegion',
      type: 'select',
      options: MAP_REGIONS,
      admin: { position: 'sidebar', description: 'Which region of the world map this continent highlights.' },
    },
    { name: 'order', type: 'number', defaultValue: 10, admin: { position: 'sidebar' } },
  ],
}
