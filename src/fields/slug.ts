import type { Field, FieldHook } from 'payload'

export const slugify = (value: string): string =>
  value
    .toString()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')

/** Paths owned by static routes; a CMS slug may not shadow them. */
export const RESERVED_ROOT_SLUGS = [
  'admin',
  'api',
  'about-us',
  'blog',
  'contact-us',
  'global-exports',
  'our-brands',
  'product',
  'services',
  'next',
  'sitemap.xml',
  'robots.txt',
]

const formatSlug =
  (fallbackField: string): FieldHook =>
  ({ value, data, originalDoc }) => {
    if (typeof value === 'string' && value.trim().length > 0) return slugify(value)
    const fallback = data?.[fallbackField] ?? originalDoc?.[fallbackField]
    if (typeof fallback === 'string' && fallback.length > 0) return slugify(fallback)
    return value
  }

type SlugOptions = { from?: string; unique?: boolean; reservedRoot?: boolean; description?: string }

export const slugField = ({
  from = 'title',
  unique = true,
  reservedRoot = false,
  description,
}: SlugOptions = {}): Field => ({
  name: 'slug',
  label: 'URL slug',
  type: 'text',
  index: true,
  unique,
  required: true,
  admin: {
    position: 'sidebar',
    description:
      description ??
      `Lower-case words separated by hyphens. Leave blank to generate from the ${from} field.`,
  },
  hooks: { beforeValidate: [formatSlug(from)] },
  validate: (value: unknown) => {
    if (typeof value !== 'string' || value.length === 0) return 'A slug is required.'
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value))
      return 'Use lower-case letters, numbers and single hyphens only.'
    if (reservedRoot && RESERVED_ROOT_SLUGS.includes(value))
      return `"${value}" is reserved by a built-in page. Choose another slug.`
    return true
  },
})
