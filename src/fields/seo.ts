import type { Field } from 'payload'

/**
 * Per-document SEO controls. Every public page type includes this group,
 * so editors can manage titles, descriptions, canonicals, social cards and indexing.
 */
export const seoField: Field = {
  name: 'seo',
  label: 'SEO & Social',
  type: 'group',
  admin: {
    description:
      'Leave fields blank to fall back to the page content and the default SEO settings in Website Settings.',
  },
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'title',
          label: 'SEO title',
          type: 'text',
          maxLength: 70,
          admin: { width: '60%', description: 'Recommended 50–60 characters.' },
        },
        {
          name: 'focusKeyword',
          label: 'Focus keyword',
          type: 'text',
          admin: {
            width: '40%',
            description: 'Editorial reference only. It is not output as a meta tag.',
          },
        },
      ],
    },
    {
      name: 'description',
      label: 'Meta description',
      type: 'textarea',
      maxLength: 170,
      admin: { description: 'Recommended 140–160 characters.' },
    },
    {
      name: 'canonical',
      label: 'Canonical URL',
      type: 'text',
      admin: {
        description:
          'Optional absolute URL. Leave blank to use this page’s own URL (recommended).',
      },
      validate: (value: unknown) => {
        if (!value) return true
        try {
          const url = new URL(String(value))
          return url.protocol === 'https:' || url.protocol === 'http:'
            ? true
            : 'Use an http(s) URL.'
        } catch {
          return 'Enter a full URL, e.g. https://example.com/page/'
        }
      },
    },
    {
      type: 'collapsible',
      label: 'Open Graph / social sharing',
      admin: { initCollapsed: true },
      fields: [
        { name: 'ogTitle', label: 'Open Graph title', type: 'text' },
        { name: 'ogDescription', label: 'Open Graph description', type: 'textarea' },
        {
          name: 'ogImage',
          label: 'Open Graph image',
          type: 'upload',
          relationTo: 'media',
          admin: { description: 'Recommended 1200×630 px.' },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'noIndex',
          label: 'Hide from search engines (noindex)',
          type: 'checkbox',
          defaultValue: false,
        },
        {
          name: 'noFollow',
          label: 'Do not follow links (nofollow)',
          type: 'checkbox',
          defaultValue: false,
        },
      ],
    },
  ],
}
