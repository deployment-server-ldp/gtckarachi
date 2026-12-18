import { ExternalLink, ShieldCheck } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { CTASection } from '@/components/ui/CTASection'
import { FAQList } from '@/components/ui/FAQList'
import { PageHero } from '@/components/ui/PageHero'
import { RichText } from '@/components/ui/RichText'
import { pathForDoc, paths } from '@/lib/paths'
import { getPayloadClient, getSettings, isDraft, publishedWhere } from '@/lib/payload'
import { buildMetadata } from '@/lib/seo'
import { formatDate } from '@/lib/utils'
import type { Continent, Country, Faq } from '@/payload-types'

export const revalidate = 3600

type Params = { params: Promise<{ continent: string; country: string }> }

const load = async (continentSlug: string, slug: string) => {
  const payload = await getPayloadClient()
  const draft = await isDraft()
  const c = (await payload.find({ collection: 'continents', where: publishedWhere(draft, { slug: { equals: continentSlug } }), draft, limit: 1, depth: 0 })).docs[0]
  if (!c) return null
  const k = (await payload.find({ collection: 'countries', where: publishedWhere(draft, { and: [{ slug: { equals: slug } }, { continent: { equals: c.id } }] }), draft, limit: 1, depth: 2 })).docs[0]
  if (!k) return null
  return { c, k }
}

export async function generateStaticParams() {
  try {
    const payload = await getPayloadClient()
    const res = await payload.find({ collection: 'countries', where: { _status: { equals: 'published' } }, limit: 1000, depth: 1, select: { slug: true, continent: true } })
    return res.docs
      .filter((d) => typeof d.continent === 'object' && d.continent)
      .map((d) => ({ continent: (d.continent as Continent).slug, country: d.slug as string }))
  } catch {
    return []
  }
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const p = await params
  const data = await load(p.continent, p.country)
  if (!data) return {}
  return buildMetadata({ seo: data.k.seo, title: `${data.k.name} — B2B Cigarette Manufacturing Information`, description: data.k.excerpt, image: data.k.featuredImage, path: paths.country(data.c.slug, data.k.slug) })
}

export default async function CountryPage({ params }: Params) {
  const p = await params
  const data = await load(p.continent, p.country)
  if (!data) notFound()
  const { c, k } = data
  const settings = await getSettings()
  const payload = await getPayloadClient()
  const faqs = (k.faqs ?? []).filter((f): f is Faq => typeof f === 'object' && f !== null)
  let related = (k.relatedCountries ?? []).filter((r): r is Country => typeof r === 'object' && r !== null && r._status === 'published')
  if (!related.length) {
    related = (await payload.find({ collection: 'countries', where: { and: [{ _status: { equals: 'published' } }, { continent: { equals: c.id } }, { id: { not_equals: k.id } }] }, limit: 6, depth: 1 })).docs
  }

  const sections = [
    { id: 'introduction', title: `${k.name}: overview`, body: k.intro },
    { id: 'business', title: 'Manufacturing and business information', body: k.businessInfo },
    { id: 'trade', title: 'Import and export considerations', body: k.tradeConsiderations },
  ].filter((s) => s.body)
  const showRegulatory = Boolean(k.regulatoryVerified && k.regulatoryInfo)

  return (
    <>
      <PageHero
        eyebrow={c.name}
        heading={k.name}
        intro={k.excerpt}
        image={k.featuredImage}
        crumbs={[{ name: 'Global Export', path: paths.exports() }, { name: c.name, path: paths.continent(c.slug) }, { name: k.name, path: paths.country(c.slug, k.slug) }]}
      />
      <section className="py-20 lg:py-28">
        <div className="container-site grid gap-16 lg:grid-cols-12">
          <aside className="lg:col-span-3">
            <nav aria-label="On this page" className="lg:sticky lg:top-32">
              <p className="mb-4 text-xs font-semibold uppercase tracking-[0.24em] text-ink/45">On this page</p>
              <ul className="space-y-2.5 border-l border-ink/10 text-sm">
                {sections.map((s) => <li key={s.id}><a href={`#${s.id}`} className="-ml-px block border-l-2 border-transparent pl-4 text-ink/65 hover:border-red hover:text-ink">{s.title}</a></li>)}
                {showRegulatory && <li><a href="#regulatory" className="-ml-px block border-l-2 border-transparent pl-4 text-ink/65 hover:border-red hover:text-ink">Regulatory information</a></li>}
                {faqs.length > 0 && <li><a href="#faq" className="-ml-px block border-l-2 border-transparent pl-4 text-ink/65 hover:border-red hover:text-ink">FAQ</a></li>}
              </ul>
            </nav>
          </aside>
          <div className="space-y-16 lg:col-span-8 lg:col-start-5">
            {k.exportStatus === 'confirmed' && (
              <p className="inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2 text-xs font-medium text-white"><ShieldCheck className="size-4 text-red" aria-hidden /> Active export market</p>
            )}
            {sections.map((s) => (
              <article key={s.id} id={s.id} className="scroll-mt-32">
                <h2 className="mb-6 text-h3 font-semibold">{s.title}</h2>
                <RichText data={s.body} />
              </article>
            ))}
            {showRegulatory && (
              <article id="regulatory" className="scroll-mt-32 rounded-[3px] border border-ink/10 bg-smoke p-8 lg:p-10">
                <h2 className="mb-6 text-h3 font-semibold">Regulatory information</h2>
                <RichText data={k.regulatoryInfo} />
                {!!k.regulatorySources?.length && (
                  <div className="mt-8 border-t border-ink/10 pt-6">
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ink/50">Sources</p>
                    <ul className="mt-3 space-y-2 text-sm">
                      {k.regulatorySources.map((s, i) => (
                        <li key={i}><a href={s.url} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1.5 text-red hover:underline">{s.title}<ExternalLink className="size-3.5" aria-hidden /></a></li>
                      ))}
                    </ul>
                  </div>
                )}
                <p className="mt-6 text-xs text-ink/50">
                  {k.regulatoryReviewedAt ? `Last reviewed ${formatDate(k.regulatoryReviewedAt)}. ` : ''}
                  Regulations change; confirm current requirements with the relevant authorities before trading.
                </p>
              </article>
            )}
            {sections.length === 0 && !showRegulatory && (
              <p className="text-ink/60">Detailed information for {k.name} is being prepared. Contact our team to discuss your requirements.</p>
            )}
          </div>
        </div>
      </section>
      {faqs.length > 0 && (
        <section id="faq" className="scroll-mt-24 bg-smoke py-20 lg:py-28">
          <div className="container-site"><FAQList items={faqs.map((f) => ({ question: f.question, answer: f.answer }))} heading={`${k.name}: frequently asked questions`} withSchema={Boolean(settings.faqSchema)} /></div>
        </section>
      )}
      {related.length > 0 && (
        <section className="py-20">
          <div className="container-site">
            <h2 className="mb-8 text-h3 font-semibold">More in {c.name}</h2>
            <ul className="flex flex-wrap gap-3">
              {related.map((r) => (
                <li key={r.id}><Link href={pathForDoc('countries', r) || paths.country(c.slug, r.slug)} className="inline-flex rounded-full border border-ink/15 px-5 py-2.5 text-sm hover:border-ink hover:bg-ink hover:text-white">{r.name}</Link></li>
              ))}
            </ul>
          </div>
        </section>
      )}
      <CTASection />
    </>
  )
}
