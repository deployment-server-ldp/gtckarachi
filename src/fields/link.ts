import type { Field } from 'payload'

export const linkableCollections = [
  'pages',
  'services',
  'products',
  'posts',
  'continents',
  'countries',
] as const

/** A link that may point at a CMS document, a path, an external URL or WhatsApp. */
export const linkField = (name = 'link', label = 'Link', required = false): Field => ({
  name,
  label,
  type: 'group',
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'type',
          type: 'radio',
          defaultValue: 'custom',
          options: [
            { label: 'Internal document', value: 'reference' },
            { label: 'Path or URL', value: 'custom' },
            { label: 'WhatsApp (from settings)', value: 'whatsapp' },
          ],
          admin: { layout: 'horizontal', width: '100%' },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'label', type: 'text', required, admin: { width: '50%' } },
        {
          name: 'reference',
          type: 'relationship',
          relationTo: [...linkableCollections],
          admin: { width: '50%', condition: (_, s) => s?.type === 'reference' },
        },
        {
          name: 'url',
          type: 'text',
          admin: {
            width: '50%',
            condition: (_, s) => s?.type === 'custom',
            description: 'e.g. /about-us/ or https://…',
          },
        },
      ],
    },
    { name: 'newTab', label: 'Open in new tab', type: 'checkbox', defaultValue: false },
  ],
})
