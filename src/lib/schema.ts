import type { Media, SiteSetting } from '@/payload-types'

import { absoluteUrl } from './paths'
import { asMedia } from './utils'

/** JSON-LD builders. Everything output here mirrors content visible on the page. */

export const orgId = () => absoluteUrl('/#organization')
export const siteId = () => absoluteUrl('/#website')

const img = (m: unknown) => {
  const media = asMedia(m) as Media | null
  return media?.url ? absoluteUrl(media.url) : undefined
}

export const organizationSchema = (s: SiteSetting | null) => {
  const sameAs = (s?.social ?? []).map((x) => x.url).filter(Boolean)
  const a = s?.address
  return {
    '@type': 'Organization',
    '@id': orgId(),
    name: s?.siteName || 'General Tobacco Karachi',
    legalName: s?.legalName || undefined,
    url: absoluteUrl('/'),
    logo: img(s?.logo),
    description: s?.defaultDescription || undefined,
    foundingDate: s?.foundingYear || undefined,
    email: s?.email || undefined,
    telephone: s?.phone || undefined,
    address: a
      ? {
          '@type': 'PostalAddress',
          streetAddress: a.street || undefined,
          addressLocality: a.city || undefined,
          addressRegion: a.region || undefined,
          postalCode: a.postalCode || undefined,
          addressCountry: a.country || undefined,
        }
      : undefined,
    contactPoint: [
      {
        '@type': 'ContactPoint',
        contactType: 'sales',
        url: s?.whatsappUrl || 'https://wa.me/923011111184',
        telephone: s?.phone || undefined,
        email: s?.email || undefined,
        availableLanguage: ['English', 'Urdu'],
      },
    ],
    sameAs: sameAs.length ? sameAs : undefined,
  }
}

export const websiteSchema = (s: SiteSetting | null) => ({
  '@type': 'WebSite',
  '@id': siteId(),
  url: absoluteUrl('/'),
  name: s?.siteName || 'General Tobacco Karachi',
  publisher: { '@id': orgId() },
  inLanguage: 'en',
})

export type Crumb = { name: string; path: string }

export const breadcrumbSchema = (crumbs: Crumb[]) => ({
  '@type': 'BreadcrumbList',
  itemListElement: crumbs.map((c, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name: c.name,
    item: absoluteUrl(c.path),
  })),
})

export const serviceSchema = (args: { name: string; description: string; path: string; image?: unknown }) => ({
  '@type': 'Service',
  name: args.name,
  description: args.description,
  url: absoluteUrl(args.path),
  image: img(args.image),
  serviceType: args.name,
  provider: { '@id': orgId() },
  areaServed: { '@type': 'Place', name: 'Worldwide' },
})

export const productSchema = (args: {
  name: string
  description?: string | null
  path: string
  images: unknown[]
  brand?: string | null
  specs?: { label: string; value: string }[]
}) => ({
  '@type': 'Product',
  name: args.name,
  description: args.description || undefined,
  url: absoluteUrl(args.path),
  image: args.images.map(img).filter(Boolean),
  brand: args.brand ? { '@type': 'Brand', name: args.brand } : undefined,
  manufacturer: { '@id': orgId() },
  additionalProperty: args.specs?.length
    ? args.specs.map((s) => ({ '@type': 'PropertyValue', name: s.label, value: s.value }))
    : undefined,
})

export const articleSchema = (args: {
  type: string
  title: string
  description: string
  path: string
  image?: unknown
  published?: string | null
  modified?: string | null
  authors: string[]
  section?: string
  keywords?: string[]
}) => ({
  '@type': args.type,
  headline: args.title,
  description: args.description,
  mainEntityOfPage: absoluteUrl(args.path),
  url: absoluteUrl(args.path),
  image: img(args.image) ? [img(args.image)] : undefined,
  datePublished: args.published || undefined,
  dateModified: args.modified || args.published || undefined,
  author: args.authors.length
    ? args.authors.map((name) => ({ '@type': 'Person', name }))
    : [{ '@id': orgId() }],
  publisher: { '@id': orgId() },
  articleSection: args.section,
  keywords: args.keywords?.length ? args.keywords.join(', ') : undefined,
  inLanguage: 'en',
})

export const faqSchema = (items: { question: string; answer: string }[]) => ({
  '@type': 'FAQPage',
  mainEntity: items.map((i) => ({
    '@type': 'Question',
    name: i.question,
    acceptedAnswer: { '@type': 'Answer', text: i.answer },
  })),
})

export const graph = (...nodes: object[]) => ({ '@context': 'https://schema.org', '@graph': nodes })
