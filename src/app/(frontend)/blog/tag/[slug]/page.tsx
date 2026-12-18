import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { BlogList, fetchPosts } from '@/components/blocks/BlogList'
import { paths } from '@/lib/paths'
import { getPayloadClient } from '@/lib/payload'
import { buildMetadata } from '@/lib/seo'
import { getTaxonomy } from '@/lib/taxonomy'

export const revalidate = 600

type Params = { params: Promise<{ slug: string }>}

export async function generateStaticParams() {
  try {
    const payload = await getPayloadClient()
    const res = await payload.find({ collection: 'tags', limit: 500, depth: 0, select: { slug: true } })
    return res.docs.map((d) => ({ slug: d.slug as string }))
  } catch {
    return []
  }
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const t = await getTaxonomy('tags', (await params).slug)
  if (!t) return {}
  return buildMetadata({ seo: t.seo, title: `${t.name} — Insights`, description: t.description || `Articles about ${t.name} from General Tobacco Karachi.`, path: paths.tag(t.slug) })
}

export default async function TagPage({ params }: Params) {
  const t = await getTaxonomy('tags', (await params).slug)
  if (!t) notFound()
  const result = await fetchPosts({ page: 1, limit: 60, where: { tags: { contains: t.id } } })
  return (
    <BlogList
      heading={t.name}
      eyebrow="Tag"
      intro={t.description}
      crumbs={[{ name: 'Blog', path: paths.blog() }, { name: t.name, path: paths.tag(t.slug) }]}
      result={{ ...result, totalPages: 1 }}
      pageHref={() => paths.tag(t.slug)}
    />
  )
}
