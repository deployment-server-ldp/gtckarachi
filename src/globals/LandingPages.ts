import type { Field, GlobalConfig, Tab } from 'payload'

import { anyone, editorsAndAbove } from '../access/roles'
import { basicEditor } from '../fields/richText'
import { seoField } from '../fields/seo'
import { revalidateGlobal } from '../hooks/revalidate'

const landing = (name: string, label: string, extra: Field[] = []): Tab => ({
  name,
  label,
  fields: [
    { name: 'eyebrow', type: 'text' },
    { name: 'heading', type: 'text', required: true },
    { name: 'intro', type: 'textarea' },
    { name: 'heroImage', type: 'upload', relationTo: 'media' },
    ...extra,
    seoField,
  ],
})

/** Built-in index pages: /services/, /our-brands/, /global-exports/, /blog/, /contact-us/ */
export const LandingPages: GlobalConfig = {
  slug: 'landing-pages',
  label: 'Index Pages',
  admin: { group: 'Website Pages', description: 'Hero copy and SEO for the built-in listing pages.' },
  access: { read: anyone, update: editorsAndAbove },
  hooks: { afterChange: [revalidateGlobal] },
  fields: [
    {
      type: 'tabs',
      tabs: [
        landing('services', 'Services index'),
        landing('brands', 'Our Brands'),
        landing('exports', 'Global Export', [
          { name: 'body', type: 'richText', editor: basicEditor },
          {
            name: 'disclaimer',
            type: 'textarea',
            admin: { description: 'Shown beneath the map, e.g. clarifying that regions are informational.' },
          },
        ]),
        landing('blog', 'Blog', [{ name: 'postsPerPage', type: 'number', defaultValue: 9, min: 3, max: 30 }]),
        landing('contact', 'Contact Us', [
          {
            name: 'inquiryTypes',
            type: 'array',
            fields: [{ name: 'label', type: 'text', required: true }],
          },
          { name: 'successMessage', type: 'textarea' },
          { name: 'privacyNote', type: 'textarea' },
        ]),
      ],
    },
  ],
}
