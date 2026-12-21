import type { Field, GlobalConfig } from 'payload'

import { anyone, editorsAndAbove } from '../access/roles'
import { basicEditor } from '../fields/richText'
import { seoField } from '../fields/seo'
import { revalidateGlobal } from '../hooks/revalidate'

const heading = (prefix: string, eyebrow = '', title = ''): Field[] => [
  { name: `${prefix}Eyebrow`, label: 'Eyebrow', type: 'text', defaultValue: eyebrow },
  { name: `${prefix}Heading`, label: 'Heading', type: 'text', defaultValue: title },
]

export const Homepage: GlobalConfig = {
  slug: 'homepage',
  label: 'Homepage',
  admin: { group: 'Website Pages' },
  access: { read: anyone, update: editorsAndAbove },
  versions: { max: 30, drafts: false },
  hooks: { afterChange: [revalidateGlobal] },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: '1 · Hero',
          fields: [
            { name: 'heroEyebrow', type: 'text' },
            { name: 'heroHeading', type: 'text', required: true },
            { name: 'heroText', type: 'textarea' },
            { name: 'heroPrimaryLabel', type: 'text', defaultValue: 'Discuss Your Manufacturing Requirements' },
            { name: 'heroSecondaryLabel', type: 'text', defaultValue: 'Explore Our Capabilities' },
            {
              name: 'heroProducts',
              label: 'Products in the scroll presentation',
              type: 'relationship',
              relationTo: 'products',
              hasMany: true,
              maxRows: 6,
              admin: { description: 'Leave empty to use products ticked “Feature in homepage hero”. 3–5 works best.' },
            },
            { name: 'heroBackground', label: 'Background image (optional)', type: 'upload', relationTo: 'media' },
            {
              name: 'marqueeItems',
              label: 'Kinetic marquee words',
              type: 'array',
              admin: { description: 'Large scrolling words shown under the hero. Keep them factual (services, values).' },
              fields: [{ name: 'text', type: 'text', required: true }],
            },
            {
              name: 'manifesto',
              label: 'Manifesto statement',
              type: 'textarea',
              admin: { description: 'One or two sentences, revealed word by word as visitors scroll. Wrap words in *asterisks* to highlight them in red.' },
            },
          ],
        },
        {
          label: '2 · Introduction',
          fields: [
            ...heading('intro'),
            { name: 'introBody', type: 'richText', editor: basicEditor },
            { name: 'introImage', type: 'upload', relationTo: 'media' },
            { name: 'introSecondaryImage', type: 'upload', relationTo: 'media' },
            {
              name: 'introPoints',
              type: 'array',
              maxRows: 6,
              fields: [
                { name: 'title', type: 'text', required: true },
                { name: 'text', type: 'textarea' },
              ],
            },
          ],
        },
        {
          label: '3 · Services',
          fields: [...heading('services'), { name: 'servicesIntro', type: 'textarea' }],
        },
        {
          label: '4 · Capabilities',
          fields: [
            ...heading('capabilities'),
            { name: 'capabilitiesIntro', type: 'textarea' },
            {
              name: 'capabilities',
              type: 'array',
              fields: [
                { name: 'title', type: 'text', required: true },
                { name: 'text', type: 'textarea' },
                { name: 'image', type: 'upload', relationTo: 'media' },
              ],
            },
          ],
        },
        {
          label: '5 · Brands',
          fields: [...heading('brands'), { name: 'brandsIntro', type: 'textarea' }, { name: 'brandsLimit', type: 'number', defaultValue: 10 }],
        },
        {
          label: '6 · Why Us',
          fields: [
            ...heading('why'),
            { name: 'whyIntro', type: 'textarea' },
            {
              name: 'whyPillars',
              type: 'array',
              fields: [
                { name: 'title', type: 'text', required: true },
                { name: 'text', type: 'textarea' },
              ],
            },
          ],
        },
        {
          label: '7 · Global Export',
          fields: [...heading('exports'), { name: 'exportsIntro', type: 'textarea' }],
        },
        {
          label: '8 · Process',
          fields: [
            ...heading('process'),
            { name: 'processIntro', type: 'textarea' },
            {
              name: 'processSteps',
              type: 'array',
              fields: [
                { name: 'title', type: 'text', required: true },
                { name: 'text', type: 'textarea' },
                { name: 'image', type: 'upload', relationTo: 'media' },
              ],
            },
          ],
        },
        {
          label: '9 · Experience',
          fields: [
            ...heading('experience'),
            { name: 'experienceText', type: 'textarea' },
            { name: 'experienceImage', type: 'upload', relationTo: 'media' },
            {
              type: 'ui',
              name: 'statsNote',
              admin: {
                components: { Field: '@/admin/StatsNote#StatsNote' },
              },
            },
          ],
        },
        {
          label: '10 · Insights',
          fields: [...heading('blog'), { name: 'blogCount', type: 'number', defaultValue: 3, min: 3, max: 4 }],
        },
        {
          label: '11 · Final CTA',
          fields: [
            { name: 'ctaHeading', type: 'text' },
            { name: 'ctaText', type: 'textarea' },
            { name: 'ctaLabel', type: 'text', defaultValue: 'Contact Our Team' },
          ],
        },
        { label: 'SEO', fields: [seoField] },
      ],
    },
  ],
}
