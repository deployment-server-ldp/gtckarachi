import { MessageCircle } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { ProductGrid, productSeries } from '@/components/cards/ProductCard'
import { ProductViewer } from '@/components/experience/ProductViewer'
import { SplitText } from '@/components/ui/SplitText'
import { Breadcrumbs } from '@/components/ui/Breadcrumbs'
import { CTASection } from '@/components/ui/CTASection'
import { JsonLd } from '@/components/ui/JsonLd'
import { MediaImage } from '@/components/ui/MediaImage'
import { PackVisual } from '@/components/ui/PackVisual'
import { RichText, lexicalToPlain } from '@/components/ui/RichText'
import { paths } from '@/lib/paths'
import { getPayloadClient, getSettings, isDraft, publishedWhere } from '@/lib/payload'
import { asMedia } from '@/lib/utils'
import { graph, productSchema } from '@/lib/schema'
import { buildMetadata } from '@/lib/seo'
import type { Product } from '@/payload-types'

export const revalidate = 3600

type Params = { params: Promise<{ slug: string }> }

const getProduct = async (slug: string) => {
  const payload = await getPayloadClient()
  const draft = await isDraft()
  const res = await payload.find({ collection: 'products', where: publishedWhere(draft, { slug: { equals: slug } }), draft, limit: 1, depth: 2 })
  return res.docs[0] ?? null
}

export async function generateStaticParams() {
  try {
    const payload = await getPayloadClient()
    const res = await payload.find({ collection: 'products', where: { _status: { equals: 'published' } }, limit: 500, depth: 0, select: { slug: true } })
    return res.docs.map((d) => ({ slug: d.slug as string }))
  } catch {
    return []
  }
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const p = await getProduct((await params).slug)
  if (!p) return {}
  return buildMetadata({
    seo: p.seo,
    title: `${p.name}${productSeries(p) ? ` — ${productSeries(p)}` : ''}`,
    description: p.excerpt || lexicalToPlain(p.description, 160),
    image: p.image,
    path: paths.product(p.slug),
  })
}

export default async function ProductPage({ params }: Params) {
  const p = await getProduct((await params).slug)
  if (!p) notFound()
  const payload = await getPayloadClient()
  const settings = await getSettings()
  const draft = await isDraft()
  const brandId = typeof p.brand === 'object' ? p.brand?.id : p.brand

  let related = (p.relatedProducts ?? []).filter((r): r is Product => typeof r === 'object' && r !== null && r._status === 'published')
  if (!related.length) {
    const res = await payload.find({
      collection: 'products',
      where: publishedWhere(draft, { and: [{ id: { not_equals: p.id } }, ...(brandId ? [{ brand: { equals: brandId } }] : [])] }),
      draft,
      limit: 5,
      depth: 1,
      sort: '_order',
    })
    related = res.docs
    if (related.length < 5) {
      const more = await payload.find({ collection: 'products', where: publishedWhere(draft, { id: { not_in: [p.id, ...related.map((r) => r.id)] } }), draft, limit: 5 - related.length, depth: 1, sort: '_order' })
      related = [...related, ...more.docs]
    }
  }

  const accent = p.accentColor || '#C4161C'
  const series = productSeries(p)
  const mainImage = asMedia(p.image)
  const gallery = (p.gallery ?? []).map((g) => g.image).filter(Boolean)
  const specs = (p.specifications ?? []).map((s) => ({ label: s.label, value: s.value }))
  const inquiry = `${settings.whatsappUrl}?text=${encodeURIComponent(`Hello, I would like to discuss manufacturing for: ${p.name}`)}`

  return (
    <>
      <section className="grain relative overflow-hidden bg-[#0b0b0b] text-white">
        <div className="pointer-events-none absolute inset-0" style={{ background: `radial-gradient(55% 60% at 30% 60%, ${accent}55, transparent 70%)` }} aria-hidden />
        <div className="pointer-events-none absolute inset-0 blueprint opacity-50" aria-hidden />
        <div className="container-site relative grid gap-12 pb-20 pt-36 lg:grid-cols-12 lg:items-center lg:pb-28 lg:pt-44">
          <div className="lg:col-span-6">
            <ProductViewer
              enabled={settings.experience?.webgl !== false}
              pack={{
                name: p.name,
                series,
                accent,
                image: mainImage?.url ? { url: mainImage.sizes?.large?.url || mainImage.url } : null,
                presentation: p.presentation3d === 'pack' ? 'pack' : 'photo',
              }}
            >
              <div className="relative aspect-square">
                <div className="absolute inset-x-[15%] bottom-[6%] h-6 rounded-[50%] bg-black/70 blur-xl" aria-hidden />
                <PackVisual image={p.image} name={p.name} accent={accent} className="absolute inset-[6%]" sizes="(min-width:1024px) 45vw, 90vw" priority />
              </div>
            </ProductViewer>
          </div>
          <div className="lg:col-span-6">
            <Breadcrumbs items={[{ name: 'Our Brands', path: paths.brands() }, { name: p.name, path: paths.product(p.slug) }]} className="mb-10" />
            {series && <p className="text-xs font-semibold uppercase tracking-[0.3em]" style={{ color: accent }}>{series}</p>}
            <h1 className="mt-4 text-h1 font-semibold tracking-[-0.03em]"><SplitText text={p.name} mode="load" /></h1>
            {p.tagline && <p className="mt-5 text-xl text-white/70">{p.tagline}</p>}
            {p.excerpt && <p className="mt-6 max-w-xl leading-relaxed text-white/60">{p.excerpt}</p>}
            <div className="mt-10 flex flex-col gap-3 sm:flex-row">
              <a href={inquiry} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-14 items-center justify-center gap-3 rounded-[3px] bg-red px-7 text-sm font-medium transition-colors hover:bg-red-deep">
                <MessageCircle className="size-4" aria-hidden /> Request Manufacturing Information
              </a>
              <Link href={paths.contact()} className="inline-flex min-h-14 items-center justify-center rounded-[3px] border border-white/20 px-7 text-sm font-medium hover:border-white hover:bg-white hover:text-ink">
                Submit a Business Inquiry
              </Link>
            </div>
          </div>
        </div>
      </section>

      {gallery.length > 0 && (
        <section className="bg-ink pb-20">
          <div className="container-site">
            <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {gallery.map((g, i) => (
                <li key={i}><MediaImage media={g} className="aspect-square rounded-[3px] bg-white/5" fit="contain" sizes="25vw" /></li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <section className="py-24 lg:py-32">
        <div className="container-site grid gap-16 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="eyebrow mb-6 text-ink/60">Product description</p>
            <h2 className="text-h2 font-semibold tracking-[-0.02em]">About {p.name}</h2>
            <div className="mt-8">
              {p.description ? <RichText data={p.description} /> : <p className="text-ink/55">Product description will be published once supplied.</p>}
            </div>
            {p.packaging && (
              <div className="mt-14 border-t border-ink/10 pt-12">
                <h2 className="text-h3 font-semibold">Packaging information</h2>
                <div className="mt-6"><RichText data={p.packaging} /></div>
              </div>
            )}
          </div>
          <aside className="lg:col-span-5">
            <div className="rounded-[3px] border border-ink/10 bg-smoke p-8 lg:sticky lg:top-32">
              <h2 className="text-lg font-semibold">Specifications</h2>
              {specs.length > 0 ? (
                <dl className="mt-6 divide-y divide-ink/10">
                  {specs.map((s) => (
                    <div key={s.label} className="grid grid-cols-2 gap-4 py-3.5 text-sm">
                      <dt className="text-ink/55">{s.label}</dt>
                      <dd className="font-medium">{s.value}</dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <p className="mt-4 text-sm leading-relaxed text-ink/55">Specifications are available on request. Contact our team to discuss your requirements.</p>
              )}
              <a href={inquiry} target="_blank" rel="noopener noreferrer" className="mt-8 flex min-h-12 items-center justify-center gap-2 rounded-[3px] bg-ink text-sm font-medium text-white hover:bg-red">
                <MessageCircle className="size-4" aria-hidden /> Discuss this product
              </a>
            </div>
          </aside>
        </div>
      </section>

      {related.length > 0 && (
        <section className="border-t border-ink/10 bg-smoke py-24">
          <div className="container-site">
            <h2 className="mb-12 text-h3 font-semibold">Related products</h2>
            <ProductGrid products={related.slice(0, 5)} />
          </div>
        </section>
      )}

      <CTASection />
      <JsonLd data={graph(productSchema({ name: p.name, description: p.excerpt, path: paths.product(p.slug), images: [p.image, ...gallery].filter(Boolean), brand: series || null, specs }))} />
    </>
  )
}
