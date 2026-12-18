import type { CollectionConfig } from 'payload'

import { editorsAndAbove, publishedOrStaff } from '../access/roles'
import { pageBlocks } from '../blocks/pageBlocks'
import { seoField } from '../fields/seo'
import { slugField } from '../fields/slug'
import { revalidateHooks } from '../hooks/revalidate'
import { draftVersions, previewFor } from './shared'

/**
 * Flexible block-built pages (legal pages, landing pages, any future page).
 * Served at /{slug}/. Built-in pages (home, about, contact…) are managed under Globals.
 */
export const Pages: CollectionConfig = {
  slug: 'pages',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'slug', '_status', 'updatedAt'],
    group: 'Website Pages',
    preview: previewFor('pages'),
  },
  access: {
    read: publishedOrStaff,
    create: editorsAndAbove,
    update: editorsAndAbove,
    delete: editorsAndAbove,
  },
  versions: draftVersions,
  hooks: revalidateHooks,
  fields: [
    { name: 'title', type: 'text', required: true },
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Hero',
          fields: [
            { name: 'eyebrow', type: 'text' },
            { name: 'heroHeading', type: 'text', admin: { description: 'Defaults to the title.' } },
            { name: 'heroIntro', type: 'textarea' },
            { name: 'heroImage', type: 'upload', relationTo: 'media' },
          ],
        },
        { label: 'Content', fields: [{ name: 'layout', type: 'blocks', blocks: pageBlocks }] },
        { label: 'SEO', fields: [seoField] },
      ],
    },
    slugField({ reservedRoot: true }),
  ],
}
