import type { GlobalConfig } from 'payload'

import { anyone, editorsAndAbove, isAdmin } from '../access/roles'
import { linkField } from '../fields/link'
import { revalidateGlobal } from '../hooks/revalidate'

export const Header: GlobalConfig = {
  slug: 'header',
  label: 'Header Navigation',
  admin: { group: 'Settings' },
  access: { read: anyone, update: editorsAndAbove },
  hooks: { afterChange: [revalidateGlobal] },
  fields: [
    {
      name: 'items',
      label: 'Menu items',
      type: 'array',
      maxRows: 8,
      fields: [
        linkField('link', 'Link', true),
        {
          name: 'dropdown',
          type: 'select',
          defaultValue: 'none',
          options: [
            { label: 'No dropdown', value: 'none' },
            { label: 'Services dropdown (all services)', value: 'services' },
            { label: 'Brands mega menu (products, 5 per row)', value: 'brands' },
            { label: 'Global Export mega menu (continents)', value: 'exports' },
            { label: 'Custom links', value: 'custom' },
          ],
        },
        {
          name: 'children',
          type: 'array',
          admin: { condition: (_, s) => s?.dropdown === 'custom' },
          fields: [linkField('link', 'Link', true), { name: 'description', type: 'text' }],
        },
      ],
    },
    { name: 'showCta', label: 'Show WhatsApp CTA button', type: 'checkbox', defaultValue: true },
    {
      name: 'megaMenuProductLimit',
      label: 'Products shown in Brands mega menu',
      type: 'number',
      defaultValue: 10,
      min: 5,
      max: 20,
    },
  ],
}

export const Footer: GlobalConfig = {
  slug: 'footer',
  label: 'Footer',
  admin: { group: 'Settings' },
  access: { read: anyone, update: editorsAndAbove },
  hooks: { afterChange: [revalidateGlobal] },
  fields: [
    { name: 'tagline', type: 'textarea' },
    {
      name: 'columns',
      type: 'array',
      maxRows: 5,
      fields: [
        { name: 'heading', type: 'text', required: true },
        {
          name: 'source',
          type: 'select',
          defaultValue: 'custom',
          options: [
            { label: 'Custom links', value: 'custom' },
            { label: 'All services (automatic)', value: 'services' },
            { label: 'Continents (automatic)', value: 'continents' },
          ],
        },
        {
          name: 'links',
          type: 'array',
          admin: { condition: (_, s) => s?.source === 'custom' },
          fields: [linkField('link', 'Link', true)],
        },
      ],
    },
    {
      name: 'legalLinks',
      type: 'array',
      fields: [linkField('link', 'Link', true)],
    },
    {
      name: 'copyright',
      type: 'text',
      defaultValue: '© {year} General Tobacco Karachi. All rights reserved.',
      admin: { description: '{year} is replaced with the current year.' },
    },
    {
      name: 'complianceNote',
      type: 'textarea',
      access: { update: ({ req }) => isAdmin(req.user) },
      admin: { description: 'Optional regulatory / B2B notice shown in the footer.' },
    },
  ],
}
