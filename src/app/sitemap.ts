import type { MetadataRoute } from 'next'

import { absoluteUrl, paths } from '@/lib/paths'
import { getPayloadClient } from '@/lib/payload'
import type { Continent } from '@/payload-types'

export const revalidate = 3600

type Seo = { seo?: { noIndex?: boolean | null; canonical?: string | null } | null }
const indexable = (d: Seo) => !d.seo?.noIndex && !d.seo?.canonical

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const payload = await getPayloadClient()
  const settings = await payload.findGlobal({ slug: 'site-settings', depth: 0 })
  if (settings.discourageIndexing) return []

  const published = { _status: { equals: 'published' } } as const
  const q = <T extends 'services' | 'pages' | 'products' | 'continents' | 'countries' | 'posts'>(collection: T, depth = 0) =>
    payload.find({ collection, where: published, limit: 5000, depth, pagination: false })

  const [services, pages, products, continents, countries, posts, categories, tags] = await Promise.all([
    q('services'),
    q('pages'),
    q('products'),
    q('continents'),
    q('countries', 1),
    q('posts'),
    payload.find({ collection: 'categories', limit: 1000, depth: 0, pagination: false }),
    payload.find({ collection: 'tags', limit: 1000, depth: 0, pagination: false }),
  ])

  const now = new Date()
  const entry = (path: string, lastModified?: string | Date, priority = 0.6, changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'] = 'monthly') => ({
    url: absoluteUrl(path),
    lastModified: lastModified ? new Date(lastModified) : now,
    changeFrequency,
    priority,
  })

  return [
    entry('/', undefined, 1, 'weekly'),
    entry(paths.about(), undefined, 0.8),
    entry(paths.services(), undefined, 0.8),
    entry(paths.brands(), undefined, 0.8),
    entry(paths.exports(), undefined, 0.7),
    entry(paths.blog(), undefined, 0.7, 'weekly'),
    entry(paths.contact(), undefined, 0.6),
    ...services.docs.filter(indexable).map((d) => entry(paths.service(d.slug), d.updatedAt, 0.9)),
    ...pages.docs.filter(indexable).map((d) => entry(paths.page(d.slug), d.updatedAt, 0.4, 'yearly')),
    ...products.docs.filter(indexable).map((d) => entry(paths.product(d.slug), d.updatedAt, 0.7)),
    ...continents.docs.filter(indexable).map((d) => entry(paths.continent(d.slug), d.updatedAt, 0.6)),
    ...countries.docs
      .filter((d) => indexable(d) && typeof d.continent === 'object' && d.continent)
      .map((d) => entry(paths.country((d.continent as Continent).slug, d.slug), d.updatedAt, 0.5)),
    ...posts.docs.filter(indexable).map((d) => entry(paths.post(d.slug), d.updatedAt, 0.6, 'monthly')),
    ...categories.docs.filter((d) => !d.seo?.noIndex).map((d) => entry(paths.category(d.slug), d.updatedAt, 0.4, 'weekly')),
    ...tags.docs.filter((d) => !d.seo?.noIndex).map((d) => entry(paths.tag(d.slug), d.updatedAt, 0.3, 'weekly')),
  ]
}
