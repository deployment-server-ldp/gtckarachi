import type { Field, GlobalConfig } from 'payload'

import { anyone, editorsAndAbove } from '../access/roles'
import { basicEditor } from '../fields/richText'
import { seoField } from '../fields/seo'
import { revalidateGlobal } from '../hooks/revalidate'

const section = (name: string, label: string, extra: Field[] = []): Field => ({
  name,
  label,
  type: 'group',
  fields: [
    { name: 'eyebrow', type: 'text' },
    { name: 'heading', type: 'text' },
    { name: 'body', type: 'richText', editor: basicEditor },
    { name: 'image', type: 'upload', relationTo: 'media' },
    ...extra,
  ],
})

const items: Field = {
  name: 'items',
  type: 'array',
  fields: [
    { name: 'title', type: 'text', required: true },
    { name: 'text', type: 'textarea' },
  ],
}

export const AboutPage: GlobalConfig = {
  slug: 'about-page',
  label: 'About Us Page',
  admin: { group: 'Website Pages' },
  access: { read: anyone, update: editorsAndAbove },
  versions: { max: 30, drafts: false },
  hooks: { afterChange: [revalidateGlobal] },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Hero',
          fields: [
            { name: 'heroEyebrow', type: 'text', defaultValue: 'About Us' },
            { name: 'heroHeading', type: 'text', required: true },
            { name: 'heroText', type: 'textarea' },
            { name: 'heroImage', type: 'upload', relationTo: 'media' },
          ],
        },
        {
          label: 'Story',
          fields: [
            section('introduction', 'Company introduction'),
            section('history', 'Our history', [
              {
                name: 'milestones',
                type: 'array',
                admin: { description: 'Add only verified milestones.' },
                fields: [
                  { name: 'year', type: 'text', required: true },
                  { name: 'title', type: 'text', required: true },
                  { name: 'text', type: 'textarea' },
                ],
              },
            ]),
            section('philosophy', 'Manufacturing philosophy'),
          ],
        },
        {
          label: 'Operations',
          fields: [
            section('capabilities', 'Our capabilities', [items]),
            section('quality', 'Quality management', [items]),
            section('principles', 'Our principles', [items]),
            section('infrastructure', 'Manufacturing infrastructure', [
              {
                name: 'gallery',
                type: 'array',
                fields: [{ name: 'image', type: 'upload', relationTo: 'media', required: true }],
              },
            ]),
            section('international', 'International business approach', [items]),
          ],
        },
        {
          label: 'CTA',
          fields: [
            { name: 'ctaHeading', type: 'text' },
            { name: 'ctaText', type: 'textarea' },
          ],
        },
        { label: 'SEO', fields: [seoField] },
      ],
    },
  ],
}
