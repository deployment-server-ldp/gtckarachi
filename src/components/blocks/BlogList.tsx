import Link from 'next/link'

import { PostCard } from '@/components/cards/PostCard'
import { PageHero } from '@/components/ui/PageHero'
import { paths } from '@/lib/paths'
import { getLandingPages, getPayloadClient, isDraft, publishedWhere } from '@/lib/payload'
import type { Crumb } from '@/lib/schema'
import { cn } from '@/lib/utils'
import type { Where } from 'payload'

export const POSTS_FALLBACK_PER_PAGE = 9

export const fetchPosts = async ({ page = 1, where, limit: override }: { page?: number; where?: Where; limit?: number }) => {
  const payload = await getPayloadClient()
  const draft = await isDraft()
  const { blog } = await getLandingPages()
  const limit = override || blog?.postsPerPage || POSTS_FALLBACK_PER_PAGE
  return payload.find({
    collection: 'posts',
    where: publishedWhere(draft, where),
    draft,
    sort: '-publishedAt',
    page,
    limit,
    depth: 1,
    select: { title: true, slug: true, excerpt: true, featuredImage: true, categories: true, publishedAt: true },
  })
}

type Props = {
  heading: string
  eyebrow?: string | null
  intro?: string | null
  crumbs: Crumb[]
  result: Awaited<ReturnType<typeof fetchPosts>>
  pageHref: (n: number) => string
  activeCategory?: string
}

export const BlogList = async ({ heading, eyebrow, intro, crumbs, result, pageHref, activeCategory }: Props) => {
  const payload = await getPayloadClient()
  const cats = await payload.find({ collection: 'categories', limit: 50, depth: 0, sort: 'name' })
  const [first, ...rest] = result.docs
  const featureFirst = result.page === 1 && first

  return (
    <>
      <PageHero eyebrow={eyebrow} heading={heading} intro={intro} crumbs={crumbs} size="sm" />
      <section className="py-16 lg:py-24">
        <div className="container-site">
          {cats.docs.length > 0 && (
            <nav aria-label="Blog categories" className="-mx-5 mb-14 overflow-x-auto px-5">
              <ul className="flex gap-2 whitespace-nowrap">
                <li><Link href={paths.blog()} className={cn('inline-flex rounded-full border px-5 py-2.5 text-sm', !activeCategory ? 'border-ink bg-ink text-white' : 'border-ink/15 hover:border-ink')}>All</Link></li>
                {cats.docs.map((c) => (
                  <li key={c.id}><Link href={paths.category(c.slug)} className={cn('inline-flex rounded-full border px-5 py-2.5 text-sm', activeCategory === c.slug ? 'border-ink bg-ink text-white' : 'border-ink/15 hover:border-ink')}>{c.name}</Link></li>
                ))}
              </ul>
            </nav>
          )}
          {result.docs.length === 0 ? (
            <p className="text-ink/60">No articles published yet.</p>
          ) : (
            <>
              {featureFirst && (
                <div className="mb-16 border-b border-ink/10 pb-16">
                  <div className="grid gap-10 lg:grid-cols-12">
                    <div className="lg:col-span-12"><PostCard post={first as never} large /></div>
                  </div>
                </div>
              )}
              <ul className="grid gap-x-8 gap-y-16 md:grid-cols-2 lg:grid-cols-3">
                {(featureFirst ? rest : result.docs).map((p, i) => (
                  <li key={p.id}><PostCard post={p as never} index={i % 3} /></li>
                ))}
              </ul>
            </>
          )}
          {result.totalPages > 1 && (
            <nav aria-label="Pagination" className="mt-20 flex items-center justify-center gap-2">
              {result.hasPrevPage && result.prevPage && <Link href={pageHref(result.prevPage)} rel="prev" className="rounded-[3px] border border-ink/15 px-4 py-2.5 text-sm hover:border-ink">← Previous</Link>}
              {Array.from({ length: result.totalPages }, (_, i) => i + 1).map((n) => (
                <Link key={n} href={pageHref(n)} aria-current={n === result.page ? 'page' : undefined} className={cn('grid size-11 place-items-center rounded-[3px] text-sm', n === result.page ? 'bg-ink text-white' : 'border border-ink/15 hover:border-ink')}>{n}</Link>
              ))}
              {result.hasNextPage && result.nextPage && <Link href={pageHref(result.nextPage)} rel="next" className="rounded-[3px] border border-ink/15 px-4 py-2.5 text-sm hover:border-ink">Next →</Link>}
            </nav>
          )}
        </div>
      </section>
    </>
  )
}
