import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { PostCard } from '@/components/cards/PostCard'
import { Breadcrumbs } from '@/components/ui/Breadcrumbs'
import { CTASection } from '@/components/ui/CTASection'
import { JsonLd } from '@/components/ui/JsonLd'
import { MediaImage } from '@/components/ui/MediaImage'
import { RichText, headingId, lexicalToPlain } from '@/components/ui/RichText'
import { paths } from '@/lib/paths'
import { getPayloadClient, isDraft, publishedWhere } from '@/lib/payload'
import { articleSchema, graph } from '@/lib/schema'
import { buildMetadata } from '@/lib/seo'
import { formatDate } from '@/lib/utils'
import type { Category, Post, Service, Tag, User } from '@/payload-types'

export const revalidate = 600

type Params = { params: Promise<{ slug: string }> }

const getPost = async (slug: string) => {
  const payload = await getPayloadClient()
  const draft = await isDraft()
  const res = await payload.find({ collection: 'posts', where: publishedWhere(draft, { slug: { equals: slug } }), draft, limit: 1, depth: 2 })
  return res.docs[0] ?? null
}

export async function generateStaticParams() {
  try {
    const payload = await getPayloadClient()
    const res = await payload.find({ collection: 'posts', where: { _status: { equals: 'published' } }, limit: 1000, depth: 0, select: { slug: true } })
    return res.docs.map((d) => ({ slug: d.slug as string }))
  } catch {
    return []
  }
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const p = await getPost((await params).slug)
  if (!p) return {}
  return buildMetadata({ seo: p.seo, title: p.title, description: p.excerpt, image: p.featuredImage, path: paths.post(p.slug), type: 'article', publishedTime: p.publishedAt, modifiedTime: p.updatedAt })
}

/** Builds a table of contents from H2/H3 headings and returns content with ids injected. */
const toc = (content: unknown) => {
  const items: { id: string; text: string; level: number }[] = []
  const root = (content as { root?: { children?: unknown[] } })?.root
  root?.children?.forEach((n) => {
    const node = n as { type?: string; tag?: string; children?: { text?: string }[] }
    if (node.type === 'heading' && (node.tag === 'h2' || node.tag === 'h3')) {
      const text = (node.children ?? []).map((c) => c.text ?? '').join('')
      items.push({ id: headingId(text), text, level: node.tag === 'h2' ? 2 : 3 })
    }
  })
  return items
}

const readingTime = (content: unknown) => {
  const words = lexicalToPlain(content, 1_000_000).split(/\s+/).filter(Boolean).length
  return Math.max(1, Math.round(words / 220))
}

export default async function PostPage({ params }: Params) {
  const post = await getPost((await params).slug)
  if (!post) notFound()
  const payload = await getPayloadClient()
  const draft = await isDraft()
  const categories = (post.categories ?? []).filter((c): c is Category => typeof c === 'object' && c !== null)
  const tags = (post.tags ?? []).filter((t): t is Tag => typeof t === 'object' && t !== null)
  const authors = (post.authors ?? []).filter((a): a is User => typeof a === 'object' && a !== null)
  const services = (post.relatedServices ?? []).filter((s): s is Service => typeof s === 'object' && s !== null && s._status === 'published')

  let related = (post.relatedPosts ?? []).filter((r): r is Post => typeof r === 'object' && r !== null && r._status === 'published')
  if (!related.length) {
    related = (
      await payload.find({
        collection: 'posts',
        where: publishedWhere(draft, { and: [{ id: { not_equals: post.id } }, ...(categories[0] ? [{ categories: { contains: categories[0].id } }] : [])] }),
        draft,
        limit: 3,
        depth: 1,
        sort: '-publishedAt',
      })
    ).docs
  }
  const headings = toc(post.content)

  return (
    <>
      <article>
        <header className="relative overflow-hidden bg-ink text-white">
          <div className="pointer-events-none absolute inset-0 blueprint opacity-50" aria-hidden />
          <div className="pointer-events-none absolute -right-40 -top-40 h-[30rem] w-[30rem] rounded-full bg-red/20 blur-[120px]" aria-hidden />
          <div className="container-site relative pb-16 pt-36 lg:pb-24 lg:pt-48">
            <Breadcrumbs items={[{ name: 'Blog', path: paths.blog() }, ...(categories[0] ? [{ name: categories[0].name, path: paths.category(categories[0].slug) }] : []), { name: post.title, path: paths.post(post.slug) }]} className="mb-10" />
            <div className="flex flex-wrap items-center gap-3 text-xs font-medium uppercase tracking-[0.2em] text-white/55">
              {categories.map((c) => <Link key={c.id} href={paths.category(c.slug)} className="text-red hover:text-white">{c.name}</Link>)}
              {post.publishedAt && <><span className="h-px w-5 bg-white/25" aria-hidden /><time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time></>}
              <span className="h-px w-5 bg-white/25" aria-hidden />
              <span>{readingTime(post.content)} min read</span>
            </div>
            <h1 className="mt-6 max-w-5xl text-h1 font-semibold tracking-[-0.03em]">{post.title}</h1>
            <p className="mt-8 max-w-3xl text-lg leading-relaxed text-white/65">{post.excerpt}</p>
            {authors.length > 0 && (
              <p className="mt-8 text-sm text-white/60">By {authors.map((a) => a.name).join(', ')}</p>
            )}
          </div>
        </header>

        {post.featuredImage ? (
          <div className="container-site -mt-px pt-12">
            <MediaImage media={post.featuredImage} className="aspect-[21/9] rounded-[3px]" priority sizes="(min-width:1400px) 1400px, 100vw" />
          </div>
        ) : null}

        <div className="container-site grid gap-14 py-16 lg:grid-cols-12 lg:py-24">
          <aside className="hidden lg:col-span-3 lg:block">
            {headings.length > 1 && (
              <nav aria-label="Table of contents" className="sticky top-32">
                <p className="mb-4 text-xs font-semibold uppercase tracking-[0.24em] text-ink/45">Contents</p>
                <ul className="space-y-2.5 border-l border-ink/10 text-sm">
                  {headings.map((h) => (
                    <li key={h.id} className={h.level === 3 ? 'pl-4' : ''}>
                      <a href={`#${h.id}`} className="-ml-px block border-l-2 border-transparent pl-4 text-ink/60 hover:border-red hover:text-ink">{h.text}</a>
                    </li>
                  ))}
                </ul>
              </nav>
            )}
          </aside>
          <div className="min-w-0 lg:col-span-8">
            <RichText data={post.content} className="[&_h2]:scroll-mt-32 [&_h3]:scroll-mt-32" />

            {!!post.gallery?.length && (
              <div className="mt-14 grid grid-cols-2 gap-3 md:grid-cols-3">
                {post.gallery.map((g, i) => (
                  <figure key={i}>
                    <MediaImage media={g.image} className="aspect-[4/3] rounded-[3px]" sizes="33vw" />
                    {g.caption && <figcaption className="mt-2 text-xs text-ink/50">{g.caption}</figcaption>}
                  </figure>
                ))}
              </div>
            )}

            {tags.length > 0 && (
              <ul className="mt-14 flex flex-wrap gap-2 border-t border-ink/10 pt-8" aria-label="Tags">
                {tags.map((t) => <li key={t.id}><Link href={paths.tag(t.slug)} className="inline-flex rounded-full bg-smoke px-4 py-2 text-xs hover:bg-ink hover:text-white">#{t.name}</Link></li>)}
              </ul>
            )}

            {services.length > 0 && (
              <div className="mt-14 rounded-[3px] bg-smoke p-8">
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-ink/50">Related services</p>
                <ul className="mt-4 space-y-2">
                  {services.map((s) => <li key={s.id}><Link href={paths.service(s.slug)} className="font-medium text-red hover:underline">{s.title} →</Link></li>)}
                </ul>
              </div>
            )}

            {authors.map((a) => (
              <div key={a.id} className="mt-10 flex gap-5 border-t border-ink/10 pt-8">
                <div className="size-14 shrink-0 overflow-hidden rounded-full bg-ink">
                  <MediaImage media={a.avatar} className="size-full" sizes="56px" placeholderLabel=" " />
                </div>
                <div>
                  <p className="font-semibold">{a.name}</p>
                  {a.jobTitle && <p className="text-sm text-ink/55">{a.jobTitle}</p>}
                  {a.bio && <p className="mt-2 text-sm leading-relaxed text-ink/65">{a.bio}</p>}
                </div>
              </div>
            ))}
          </div>
        </div>
      </article>

      {related.length > 0 && (
        <section className="border-t border-ink/10 bg-smoke py-20 lg:py-28">
          <div className="container-site">
            <h2 className="mb-12 text-h3 font-semibold">Related insights</h2>
            <ul className="grid gap-10 md:grid-cols-3">
              {related.slice(0, 3).map((r, i) => <li key={r.id}><PostCard post={r} index={i} /></li>)}
            </ul>
          </div>
        </section>
      )}
      <CTASection />
      {post.schemaType !== 'none' && (
        <JsonLd
          data={graph(
            articleSchema({
              type: post.schemaType || 'BlogPosting',
              title: post.title,
              description: post.excerpt,
              path: paths.post(post.slug),
              image: post.featuredImage,
              published: post.publishedAt,
              modified: post.updatedAt,
              authors: authors.map((a) => a.name),
              section: categories[0]?.name,
              keywords: tags.map((t) => t.name),
            }),
          )}
        />
      )}
    </>
  )
}
