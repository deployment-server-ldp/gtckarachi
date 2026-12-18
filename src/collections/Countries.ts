import type { CollectionConfig } from 'payload'
import { ValidationError } from 'payload'

import { editorsAndAbove, publishedOrStaff } from '../access/roles'
import { basicEditor } from '../fields/richText'
import { seoField } from '../fields/seo'
import { slugField } from '../fields/slug'
import { revalidateHooks } from '../hooks/revalidate'
import { draftVersions, previewFor } from './shared'

/** /global-exports/{continent}/{country}/ */
export const Countries: CollectionConfig = {
  slug: 'countries',
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'continent', 'regulatoryVerified', '_status', 'updatedAt'],
    group: 'Global Export',
    preview: previewFor('countries'),
    description:
      'Add a country here and it appears under its continent automatically. Never state that the company exports to a country unless confirmed.',
  },
  defaultSort: 'name',
  access: {
    read: publishedOrStaff,
    create: editorsAndAbove,
    update: editorsAndAbove,
    delete: editorsAndAbove,
  },
  versions: draftVersions,
  hooks: {
    ...revalidateHooks,
    beforeValidate: [
      async ({ data, req, originalDoc }) => {
        // Slugs must be unique within a continent (the same slug may exist on two continents).
        const slug = data?.slug ?? originalDoc?.slug
        const continent = data?.continent ?? originalDoc?.continent
        if (!slug || !continent) return data
        const continentId = typeof continent === 'object' ? continent.id : continent
        const clash = await req.payload.find({
          collection: 'countries',
          where: {
            and: [
              { slug: { equals: slug } },
              { continent: { equals: continentId } },
              ...(originalDoc?.id ? [{ id: { not_equals: originalDoc.id } }] : []),
            ],
          },
          limit: 1,
          depth: 0,
          draft: true,
          req,
        })
        if (clash.totalDocs > 0) {
          throw new ValidationError({
            errors: [{ path: 'slug', message: 'Another country on this continent already uses this slug.' }],
          })
        }
        return data
      },
    ],
  },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'name', type: 'text', required: true, admin: { width: '50%' } },
        { name: 'continent', type: 'relationship', relationTo: 'continents', required: true, admin: { width: '50%' } },
      ],
    },
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Introduction',
          fields: [
            { name: 'excerpt', type: 'textarea', required: true, admin: { description: 'Card / menu summary.' } },
            { name: 'featuredImage', type: 'upload', relationTo: 'media' },
            { name: 'intro', label: 'Country-specific introduction', type: 'richText', editor: basicEditor },
          ],
        },
        {
          label: 'Business & Trade',
          fields: [
            { name: 'businessInfo', label: 'Manufacturing & business information', type: 'richText', editor: basicEditor },
            { name: 'tradeConsiderations', label: 'Import / export considerations', type: 'richText', editor: basicEditor },
            {
              name: 'exportStatus',
              type: 'select',
              defaultValue: 'unstated',
              options: [
                { label: 'Not stated (default — no claim is made)', value: 'unstated' },
                { label: 'Confirmed active export market (verified)', value: 'confirmed' },
              ],
              admin: {
                description:
                  'Only choose “Confirmed” when management has verified current exports to this country.',
              },
            },
          ],
        },
        {
          label: 'Regulatory',
          description:
            'Regulatory information must be verified against authoritative sources before publishing. It is hidden on the website until “Verified” is ticked.',
          fields: [
            { name: 'regulatoryInfo', label: 'Applicable regulatory information', type: 'richText', editor: basicEditor },
            {
              name: 'regulatorySources',
              label: 'Authoritative sources',
              type: 'array',
              fields: [
                { name: 'title', type: 'text', required: true },
                { name: 'url', type: 'text', required: true },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'regulatoryVerified', label: 'Verified', type: 'checkbox', defaultValue: false },
                { name: 'regulatoryReviewedAt', label: 'Last reviewed', type: 'date' },
              ],
            },
          ],
        },
        {
          label: 'FAQ & Related',
          fields: [
            { name: 'faqs', type: 'relationship', relationTo: 'faqs', hasMany: true },
            {
              name: 'relatedCountries',
              type: 'relationship',
              relationTo: 'countries',
              hasMany: true,
              filterOptions: ({ id }) => ({ id: { not_equals: id } }),
              admin: { description: 'Leave empty to show other countries on the same continent.' },
            },
          ],
        },
        { label: 'SEO', fields: [seoField] },
      ],
    },
    slugField({ from: 'name', unique: false }),
  ],
}
