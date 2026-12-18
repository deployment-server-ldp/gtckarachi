import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { RenderBlocks } from '@/components/blocks/RenderBlocks'
import { ServiceTemplate } from '@/components/blocks/ServiceTemplate'
import { PageHero } from '@/components/ui/PageHero'
import { paths } from '@/lib/paths'
import { getPayloadClient, isDraft, publishedWhere } from '@/lib/payload'
import { buildMetadata } from '@/lib/seo'
import type { Page, Service } from '@/payload-types'

export const revalidate = 3600
export const dynamicParams = true

type Params = { params: Promise<{ slug: string }> }

/** Root-level slugs: manufacturing services first, then CMS pages. */
const resolve = async (slug: string): Promise<{ kind: 'service'; doc: Service } | { kind: 'page'; doc: Page } | null> => {
  const payload = await getPayloadClient()
  const draft = await isDraft()
  const svc = await payload.find({ collection: 'services', where: publishedWhere(draft, { slug: { equals: slug } }), draft, limit: 1, depth: 2 })
  if (svc.docs[0]) return { kind: 'service', doc: svc.docs[0] }
  const page = await payload.find({ collection: 'pages', where: publishedWhere(draft, { slug: { equals: slug } }), draft, limit: 1, depth: 2 })
  if (page.docs[0]) return { kind: 'page', doc: page.docs[0] }
  return null
}

export async function generateStaticParams() {
  try {
    const payload = await getPayloadClient()
    const [s, p] = await Promise.all([
      payload.find({ collection: 'services', where: { _status: { equals: 'published' } }, limit: 100, depth: 0, select: { slug: true } }),
      payload.find({ collection: 'pages', where: { _status: { equals: 'published' } }, limit: 500, depth: 0, select: { slug: true } }),
    ])
    return [...s.docs, ...p.docs].map((d) => ({ slug: d.slug as string }))
  } catch {
    return []
  }
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params
  const r = await resolve(slug)
  if (!r) return {}
  if (r.kind === 'service') {
    const s = r.doc
    return buildMetadata({ seo: s.seo, title: s.title, description: s.answerSummary || s.excerpt, image: s.heroImage || s.cardImage, path: paths.service(s.slug) })
  }
  const p = r.doc
  return buildMetadata({ seo: p.seo, title: p.title, description: p.heroIntro, image: p.heroImage, path: paths.page(p.slug) })
}

export default async function RootSlugPage({ params }: Params) {
  const { slug } = await params
  const r = await resolve(slug)
  if (!r) notFound()
  if (r.kind === 'service') return <ServiceTemplate service={r.doc} />
  const p = r.doc
  return (
    <>
      <PageHero eyebrow={p.eyebrow} heading={p.heroHeading || p.title} intro={p.heroIntro} image={p.heroImage} crumbs={[{ name: p.title, path: paths.page(p.slug) }]} size="sm" />
      <RenderBlocks blocks={p.layout} />
    </>
  )
}
