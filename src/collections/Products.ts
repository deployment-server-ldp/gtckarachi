import type { CollectionConfig } from 'payload'

import { editorsAndAbove, publishedOrStaff } from '../access/roles'
import { basicEditor } from '../fields/richText'
import { seoField } from '../fields/seo'
import { slugField } from '../fields/slug'
import { revalidateHooks } from '../hooks/revalidate'
import { draftVersions, previewFor } from './shared'

/** Individual product / pack entries. Served at /product/{slug}/ */
export const Products: CollectionConfig = {
  slug: 'products',
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'brand', 'showInHero', '_status'],
    group: 'Manufacturing',
    preview: previewFor('products'),
    description:
      'Drag rows to reorder (the order is used across the website). Product artwork is displayed exactly as uploaded.',
  },
  defaultSort: '_order',
  orderable: true,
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
      type: 'row',
      fields: [
        { name: 'brand', type: 'relationship', relationTo: 'brands', admin: { width: '50%' } },
        {
          name: 'seriesLabel',
          label: 'Series / category label',
          type: 'text',
          admin: { width: '50%', description: 'Overrides the brand name on cards, e.g. “Premium Series”.' },
        },
      ],
    },
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Imagery',
          fields: [
            {
              name: 'image',
              label: 'Main product image',
              type: 'upload',
              relationTo: 'media',
              admin: {
                description:
                  'Transparent PNG/WebP of the original pack artwork works best. Until uploaded, a neutral placeholder is shown.',
              },
            },
            {
              name: 'gallery',
              label: 'Additional images',
              type: 'array',
              fields: [{ name: 'image', type: 'upload', relationTo: 'media', required: true }],
            },
            {
              name: 'presentation3d',
              label: '3D presentation',
              type: 'select',
              defaultValue: 'photo',
              options: [
                { label: 'Photo — show the uploaded image as-is on a floating plate', value: 'photo' },
                { label: 'Pack — place flat front-of-pack artwork on a 3D pack', value: 'pack' },
              ],
              admin: {
                description:
                  'Choose “Pack” only when the main image is flat, front-facing artwork. The image itself is never altered; the pack is sized to its proportions.',
              },
            },
            {
              name: 'accentColor',
              type: 'text',
              defaultValue: '#C4161C',
              admin: {
                description:
                  'Hex colour used for lighting and accents around this product (hero and detail page), e.g. #C4161C.',
              },
              validate: (v: unknown) =>
                !v || /^#([0-9a-fA-F]{6})$/.test(String(v)) ? true : 'Use a 6-digit hex colour like #C4161C.',
            },
          ],
        },
        {
          label: 'Description',
          fields: [
            { name: 'tagline', type: 'text' },
            { name: 'excerpt', type: 'textarea', admin: { description: 'Short summary for cards and SEO fallback.' } },
            { name: 'description', type: 'richText', editor: basicEditor },
          ],
        },
        {
          label: 'Specifications',
          description:
            'Only enter verified specifications. Leave empty until confirmed — the section is hidden when empty.',
          fields: [
            {
              name: 'specifications',
              type: 'array',
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'label', type: 'text', required: true, admin: { width: '40%' } },
                    { name: 'value', type: 'text', required: true, admin: { width: '60%' } },
                  ],
                },
              ],
            },
            { name: 'packaging', label: 'Packaging information', type: 'richText', editor: basicEditor },
          ],
        },
        {
          label: 'Related',
          fields: [
            {
              name: 'relatedProducts',
              type: 'relationship',
              relationTo: 'products',
              hasMany: true,
              filterOptions: ({ id }) => ({ id: { not_equals: id } }),
              admin: { description: 'Leave empty to show other products from the same brand automatically.' },
            },
          ],
        },
        { label: 'SEO', fields: [seoField] },
      ],
    },
    slugField({ from: 'name' }),
    {
      name: 'showInHero',
      label: 'Feature in homepage hero',
      type: 'checkbox',
      defaultValue: false,
      admin: { position: 'sidebar' },
    },
    {
      name: 'showInMenu',
      label: 'Show in “Our Brands” mega menu',
      type: 'checkbox',
      defaultValue: true,
      admin: { position: 'sidebar' },
    },
  ],
}
