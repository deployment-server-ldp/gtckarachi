import { ArrowUpRight } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { CTASection } from '@/components/ui/CTASection'
import { PageHero } from '@/components/ui/PageHero'
import { RichText } from '@/components/ui/RichText'
import { paths } from '@/lib/paths'
import { getPayloadClient, isDraft, publishedWhere } from '@/lib/payload'
import { buildMetadata } from '@/lib/seo'

export const revalidate = 3600

type Params = { params: Promise<{ continent: string }> }

const load = async (slug: string) => {
  const payload = await getPayloadClient()
  const draft = await isDraft()
  const c = (await payload.find({ collection: 'continents', where: publishedWhere(draft, { slug: { equals: slug } }), draft, limit: 1, depth: 1 })).docs[0]
  if (!c) return null
  const countries = await payload.find({ collection: 'countries', where: publishedWhere(draft, { continent: { equals: c.id } }), draft, sort: 'name', limit: 500, depth: 0 })
  return { c, countries: countries.docs }
}

export async function generateStaticParams() {
  try {
    const payload = await getPayloadClient()
    const res = await payload.find({ collection: 'continents', where: { _status: { equals: 'published' } }, limit: 50, depth: 0, select: { slug: true } })
    return res.docs.map((d) => ({ continent: d.slug as string }))
  } catch {
    return []
  }
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const data = await load((await params).continent)
  if (!data) return {}
  return buildMetadata({ seo: data.c.seo, title: `${data.c.name} — Global Export`, description: data.c.description, image: data.c.featuredImage, path: paths.continent(data.c.slug) })
}

export default async function ContinentPage({ params }: Params) {
  const data = await load((await params).continent)
  if (!data) notFound()
  const { c, countries } = data
  return (
    <>
      <PageHero
        eyebrow="Global Export"
        heading={c.name}
        intro={c.description}
        image={c.featuredImage}
        crumbs={[{ name: 'Global Export', path: paths.exports() }, { name: c.name, path: paths.continent(c.slug) }]}
      />
      {c.content && (
        <section className="py-20 lg:py-28">
          <div className="container-site max-w-4xl"><RichText data={c.content} /></div>
        </section>
      )}
      <section className="bg-smoke py-20 lg:py-28">
        <div className="container-site">
          <h2 className="mb-10 text-h3 font-semibold">Country information — {c.name}</h2>
          {countries.length ? (
            <ul className="grid gap-px overflow-hidden rounded-[3px] border border-ink/10 bg-ink/10 sm:grid-cols-2 lg:grid-cols-3">
              {countries.map((k) => (
                <li key={k.id}>
                  <Link href={paths.country(c.slug, k.slug)} className="group flex h-full flex-col gap-3 bg-white p-7 transition-colors hover:bg-ink hover:text-white">
                    <span className="flex items-center justify-between text-lg font-semibold">{k.name}<ArrowUpRight className="size-4 text-red" aria-hidden /></span>
                    <span className="line-clamp-2 text-sm opacity-60">{k.excerpt}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="max-w-2xl text-ink/60">Country pages for {c.name} are being prepared. Contact our team to discuss business requirements for this region.</p>
          )}
        </div>
      </section>
      <CTASection />
    </>
  )
}
