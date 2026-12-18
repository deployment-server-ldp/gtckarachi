import { Fragment } from 'react'

import { ProductGrid } from '@/components/cards/ProductCard'
import { ServiceGrid } from '@/components/cards/ServiceGrid'
import { Button } from '@/components/ui/Button'
import { FAQList } from '@/components/ui/FAQList'
import { MediaImage } from '@/components/ui/MediaImage'
import { RichText } from '@/components/ui/RichText'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { resolveLink } from '@/lib/links'
import { getProducts, getServices, getSettings } from '@/lib/payload'
import { cn } from '@/lib/utils'
import type { Faq, Page } from '@/payload-types'

type Block = NonNullable<Page['layout']>[number]

export const RenderBlocks = async ({ blocks }: { blocks: Page['layout'] }) => {
  if (!blocks?.length) return null
  const settings = await getSettings()
  const needsServices = blocks.some((b) => b.blockType === 'servicesGrid')
  const needsProducts = blocks.some((b) => b.blockType === 'productsGrid')
  const [services, products] = await Promise.all([needsServices ? getServices() : [], needsProducts ? getProducts(50) : []])

  const render = (b: Block) => {
    switch (b.blockType) {
      case 'content':
        return (
          <section className="py-16 lg:py-20">
            <div className="container-site max-w-4xl">
              {b.heading && <h2 className="mb-8 text-h2 font-semibold tracking-[-0.02em]">{b.heading}</h2>}
              <RichText data={b.body} />
            </div>
          </section>
        )
      case 'split':
        return (
          <section className="py-16 lg:py-24">
            <div className="container-site grid items-center gap-12 lg:grid-cols-2">
              <MediaImage media={b.image} className={cn('aspect-[4/3] rounded-[3px]', b.imageSide === 'left' ? 'lg:order-first' : 'lg:order-last')} sizes="(min-width:1024px) 50vw, 100vw" placeholderTone="light" />
              <div data-reveal>
                {b.eyebrow && <p className="eyebrow mb-6 text-ink/60">{b.eyebrow}</p>}
                <h2 className="text-h2 font-semibold tracking-[-0.02em]">{b.heading}</h2>
                {b.body && <p className="mt-6 text-lg leading-relaxed text-ink/65">{b.body}</p>}
              </div>
            </div>
          </section>
        )
      case 'cta': {
        const link = resolveLink(b.primary as never, settings.whatsappUrl)
        return (
          <section className="py-16">
            <div className="container-site">
              <div className="relative overflow-hidden rounded-[3px] bg-ink p-10 text-white lg:p-16">
                <div className="pointer-events-none absolute -right-20 -top-20 h-80 w-80 rounded-full bg-red/30 blur-[100px]" aria-hidden />
                <h2 className="relative max-w-3xl text-h2 font-semibold">{b.heading}</h2>
                {b.text && <p className="relative mt-5 max-w-2xl text-white/65">{b.text}</p>}
                {link && <div className="relative mt-8"><Button href={link.href}>{link.label}</Button></div>}
              </div>
            </div>
          </section>
        )
      }
      case 'faqList': {
        const faqs = (b.faqs ?? []).filter((f): f is Faq => typeof f === 'object' && f !== null)
        return (
          <section className="py-16 lg:py-24">
            <div className="container-site">
              <FAQList items={faqs.map((f) => ({ question: f.question, answer: f.answer }))} heading={b.heading} withSchema={Boolean(settings.faqSchema)} />
            </div>
          </section>
        )
      }
      case 'servicesGrid':
        return (
          <section className="py-16 lg:py-24">
            <div className="container-site">
              {b.heading && <SectionHeading heading={b.heading} className="mb-12" />}
              <ServiceGrid services={services} />
            </div>
          </section>
        )
      case 'productsGrid':
        return (
          <section className="py-16 lg:py-24">
            <div className="container-site">
              {b.heading && <SectionHeading heading={b.heading} className="mb-12" />}
              <ProductGrid products={products.slice(0, b.limit ?? 10)} />
            </div>
          </section>
        )
      default:
        return null
    }
  }

  return (
    <>
      {blocks.map((b, i) => (
        <Fragment key={b.id ?? i}>{render(b)}</Fragment>
      ))}
    </>
  )
}
