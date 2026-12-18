import { ArrowUpRight } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'

import { CTASection } from '@/components/ui/CTASection'
import { MediaImage } from '@/components/ui/MediaImage'
import { PageHero } from '@/components/ui/PageHero'
import { RichText } from '@/components/ui/RichText'
import { WorldMap } from '@/components/ui/WorldMap'
import { paths } from '@/lib/paths'
import { getContinents, getLandingPages } from '@/lib/payload'
import { buildMetadata } from '@/lib/seo'

export const revalidate = 3600

export async function generateMetadata(): Promise<Metadata> {
  const { exports: l } = await getLandingPages()
  return buildMetadata({ seo: l?.seo, title: l?.heading || 'Global Export', description: l?.intro, image: l?.heroImage, path: paths.exports() })
}

export default async function GlobalExportsPage() {
  const [{ exports: l }, continents] = await Promise.all([getLandingPages(), getContinents()])
  return (
    <>
      <PageHero eyebrow={l?.eyebrow} heading={l?.heading || 'Global Export'} intro={l?.intro} crumbs={[{ name: 'Global Export', path: paths.exports() }]} />
      <section className="relative overflow-hidden bg-ink pb-24 text-white">
        <div className="container-site">
          <WorldMap regions={continents.map((c) => ({ region: c.mapRegion || c.slug, name: c.name, href: paths.continent(c.slug), countryCount: c.countryList.length }))} />
          {l?.disclaimer && <p className="mx-auto mt-8 max-w-3xl text-center text-xs leading-relaxed text-white/45">{l.disclaimer}</p>}
        </div>
      </section>
      {l?.body && (
        <section className="py-20 lg:py-28">
          <div className="container-site max-w-4xl"><RichText data={l.body} /></div>
        </section>
      )}
      <section className="bg-smoke py-20 lg:py-28">
        <div className="container-site">
          <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {continents.map((c, i) => (
              <li key={c.id} data-reveal style={{ ['--reveal-delay' as string]: `${(i % 3) * 70}ms` }}>
                <Link href={paths.continent(c.slug)} className="group flex h-full flex-col overflow-hidden rounded-[3px] bg-white transition-shadow duration-700 hover:shadow-[0_30px_60px_-30px_rgba(0,0,0,0.35)]">
                  <MediaImage media={c.featuredImage} className="aspect-[16/9] transition-transform duration-[1200ms] group-hover:scale-105" sizes="(min-width:1024px) 33vw, 100vw" placeholderLabel={c.name} />
                  <div className="flex flex-1 flex-col p-7">
                    <span className="text-xs font-semibold tabular-nums tracking-[0.2em] text-red">{String(i + 1).padStart(2, '0')}</span>
                    <h2 className="mt-3 flex items-center justify-between text-2xl font-semibold">{c.name}<ArrowUpRight className="size-5 text-red opacity-0 transition-opacity group-hover:opacity-100" aria-hidden /></h2>
                    <p className="mt-3 line-clamp-3 text-ink/60">{c.description}</p>
                    {c.countryList.length > 0 && <p className="mt-auto pt-6 text-xs uppercase tracking-[0.2em] text-ink/45">{c.countryList.length} country {c.countryList.length === 1 ? 'page' : 'pages'}</p>}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <CTASection />
    </>
  )
}
