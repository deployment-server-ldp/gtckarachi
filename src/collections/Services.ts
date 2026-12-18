import type { CollectionConfig } from 'payload'

import { editorsAndAbove, publishedOrStaff } from '../access/roles'
import { basicEditor } from '../fields/richText'
import { seoField } from '../fields/seo'
import { slugField } from '../fields/slug'
import { revalidateHooks } from '../hooks/revalidate'
import { draftVersions, previewFor } from './shared'

const pointsField = (name: string, label: string) => ({
  name,
  label,
  type: 'array' as const,
  fields: [
    { name: 'title', type: 'text' as const, required: true },
    { name: 'description', type: 'textarea' as const },
  ],
})

/** Manufacturing services. Each is served at the site root: /{slug}/ */
export const Services: CollectionConfig = {
  slug: 'services',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'slug', 'order', '_status', 'updatedAt'],
    group: 'Manufacturing',
    preview: previewFor('services'),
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
    {
      type: 'row',
      fields: [
        { name: 'title', type: 'text', required: true, admin: { width: '60%' } },
        { name: 'shortTitle', type: 'text', admin: { width: '40%', description: 'Used in menus.' } },
      ],
    },
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Card & Hero',
          fields: [
            {
              name: 'excerpt',
              type: 'textarea',
              required: true,
              admin: { description: 'Short description for cards and menus.' },
            },
            { name: 'cardImage', type: 'upload', relationTo: 'media' },
            { name: 'heroEyebrow', type: 'text' },
            { name: 'heroHeading', type: 'text' },
            { name: 'heroIntro', type: 'textarea' },
            { name: 'heroImage', type: 'upload', relationTo: 'media' },
            {
              name: 'designVariant',
              type: 'select',
              defaultValue: 'split',
              options: [
                { label: 'Split hero with numbered overview', value: 'split' },
                { label: 'Full-bleed dark hero with capability rail', value: 'immersive' },
                { label: 'Editorial hero with timeline', value: 'editorial' },
                { label: 'Material swatch hero (packaging)', value: 'material' },
              ],
              admin: { description: 'Layout variation for this service page.' },
            },
          ],
        },
        {
          label: 'Introduction',
          fields: [
            {
              name: 'answerSummary',
              label: 'Direct answer (AEO)',
              type: 'textarea',
              admin: {
                description:
                  'One or two sentences that directly answer “What is this service?”. Shown near the top of the page.',
              },
            },
            { name: 'introHeading', type: 'text' },
            { name: 'intro', type: 'richText', editor: basicEditor },
            { name: 'overviewHeading', type: 'text' },
            pointsField('overview', 'Service overview points'),
          ],
        },
        {
          label: 'Capabilities & Process',
          fields: [
            { name: 'capabilitiesHeading', type: 'text' },
            { name: 'capabilitiesIntro', type: 'textarea' },
            pointsField('capabilities', 'Capabilities'),
            { name: 'processHeading', type: 'text' },
            pointsField('process', 'Process steps'),
          ],
        },
        {
          label: 'Packaging & Quality',
          fields: [
            { name: 'packagingHeading', type: 'text' },
            { name: 'packaging', type: 'richText', editor: basicEditor },
            { name: 'packagingImage', type: 'upload', relationTo: 'media' },
            { name: 'qualityHeading', type: 'text' },
            { name: 'quality', type: 'richText', editor: basicEditor },
          ],
        },
        {
          label: 'FAQ & Related',
          fields: [
            { name: 'faqs', type: 'relationship', relationTo: 'faqs', hasMany: true },
            {
              name: 'relatedServices',
              type: 'relationship',
              relationTo: 'services',
              hasMany: true,
              filterOptions: ({ id }) => ({ id: { not_equals: id } }),
            },
            { name: 'ctaHeading', type: 'text' },
            { name: 'ctaText', type: 'textarea' },
            { name: 'ctaLabel', type: 'text', defaultValue: 'Discuss Your Manufacturing Requirements' },
          ],
        },
        { label: 'SEO', fields: [seoField] },
      ],
    },
    slugField({ reservedRoot: true }),
    {
      name: 'order',
      type: 'number',
      defaultValue: 10,
      admin: { position: 'sidebar', description: 'Lower numbers appear first.' },
    },
  ],
}
