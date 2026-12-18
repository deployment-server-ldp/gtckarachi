import type { Metadata } from 'next'

import { BlogList, fetchPosts } from '@/components/blocks/BlogList'
import { CTASection } from '@/components/ui/CTASection'
import { paths } from '@/lib/paths'
import { getLandingPages } from '@/lib/payload'
import { buildMetadata } from '@/lib/seo'

export const revalidate = 600

export async function generateMetadata(): Promise<Metadata> {
  const { blog } = await getLandingPages()
  return buildMetadata({ seo: blog?.seo, title: blog?.heading || 'Insights', description: blog?.intro, image: blog?.heroImage, path: paths.blog() })
}

export default async function BlogIndex() {
  const [{ blog }, result] = await Promise.all([getLandingPages(), fetchPosts({ page: 1 })])
  return (
    <>
      <BlogList heading={blog?.heading || 'Insights'} eyebrow={blog?.eyebrow} intro={blog?.intro} crumbs={[{ name: 'Blog', path: paths.blog() }]} result={result} pageHref={paths.blog} />
      <CTASection />
    </>
  )
}
