import type { Metadata } from 'next'
import { notFound, permanentRedirect } from 'next/navigation'

import { BlogList, fetchPosts } from '@/components/blocks/BlogList'
import { paths } from '@/lib/paths'
import { getLandingPages } from '@/lib/payload'
import { buildMetadata } from '@/lib/seo'

export const revalidate = 600

type Params = { params: Promise<{ page: string }> }

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const n = Number((await params).page)
  const { blog } = await getLandingPages()
  return buildMetadata({ title: `${blog?.heading || 'Insights'} — Page ${n}`, description: blog?.intro, path: paths.blog(n) })
}

export default async function BlogPaged({ params }: Params) {
  const n = Number((await params).page)
  if (!Number.isInteger(n) || n < 1) notFound()
  if (n === 1) permanentRedirect(paths.blog())
  const [{ blog }, result] = await Promise.all([getLandingPages(), fetchPosts({ page: n })])
  if (n > result.totalPages) notFound()
  return <BlogList heading={blog?.heading || 'Insights'} eyebrow={blog?.eyebrow} intro={`Page ${n} of ${result.totalPages}`} crumbs={[{ name: 'Blog', path: paths.blog() }, { name: `Page ${n}`, path: paths.blog(n) }]} result={result} pageHref={paths.blog} />
}
