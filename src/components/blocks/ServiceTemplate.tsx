import { ArrowUpRight, MessageCircle } from 'lucide-react'
import Link from 'next/link'

import { Breadcrumbs } from '@/components/ui/Breadcrumbs'
import { CTASection } from '@/components/ui/CTASection'
import { FAQList } from '@/components/ui/FAQList'
import { JsonLd } from '@/components/ui/JsonLd'
import { MediaImage } from '@/components/ui/MediaImage'
import { RichText } from '@/components/ui/RichText'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { paths } from '@/lib/paths'
import { getServices, getSettings } from '@/lib/payload'
import { graph, serviceSchema } from '@/lib/schema'
import { cn } from '@/lib/utils'
import type { Faq, Service } from '@/payload-types'

type Point = { title: string; description?: string | null; id?: string | null }

const crumbsFor = (s: Service) => [
  { name: 'Services', path: paths.services() },
  { name: s.shortTitle || s.title, path: paths.service(s.slug) },
]

/* ── Hero variants ─────────────────────────────────────────── */
const Hero = ({ s, whatsapp }: { s: Service; whatsapp: string }) => {
  const heading = s.heroHeading || s.title
  const cta = (
    <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-14 items-center gap-3 rounded-[3px] bg-red px-7 text-sm font-medium text-white transition-colors hover:bg-red-deep">
      <MessageCircle className="size-4" aria-hidden /> {s.ctaLabel || 'Discuss Your Manufacturing Requirements'}
    </a>
  )

  if (s.designVariant === 'immersive') {
    return (
      <section className="grain relative flex min-h-[92svh] items-end overflow-hidden bg-ink text-white">
        <MediaImage media={s.heroImage} className="absolute inset-0 opacity-50" priority sizes="100vw" placeholderLabel=" " />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/70 to-ink/20" aria-hidden />
        <div className="container-site relative pb-16 pt-40 lg:pb-24">
          <Breadcrumbs items={crumbsFor(s)} className="mb-10" />
          {s.heroEyebrow && <p className="eyebrow mb-7 text-white/65">{s.heroEyebrow}</p>}
          <h1 className="max-w-6xl text-display font-semibold tracking-[-0.035em]">{heading}</h1>
          <div className="mt-10 grid gap-10 border-t border-white/15 pt-10 lg:grid-cols-12">
            <p className="text-lg leading-relaxed text-white/65 lg:col-span-7">{s.heroIntro}</p>
            <div className="lg:col-span-5 lg:text-right">{cta}</div>
          </div>
        </div>
      </section>
    )
  }

  if (s.designVariant === 'editorial') {
    return (
      <section className="relative overflow-hidden bg-charcoal text-white">
        <div className="pointer-events-none absolute inset-0 blueprint" aria-hidden />
        <div className="container-site relative grid gap-12 pb-20 pt-40 lg:grid-cols-12 lg:pb-28 lg:pt-52">
          <div className="lg:col-span-12"><Breadcrumbs items={crumbsFor(s)} /></div>
          <div className="lg:col-span-8">
            {s.heroEyebrow && <p className="eyebrow mb-7 text-white/65">{s.heroEyebrow}</p>}
            <h1 className="text-h1 font-semibold tracking-[-0.03em]">{heading}</h1>
          </div>
          <div className="flex flex-col justify-end gap-8 lg:col-span-4">
            <p className="text-white/65">{s.heroIntro}</p>
            {cta}
          </div>
          <div className="lg:col-span-12">
            <MediaImage media={s.heroImage} className="aspect-[21/8] rounded-[3px]" priority sizes="100vw" placeholderLabel="Contract manufacturing — image to be uploaded" />
          </div>
        </div>
      </section>
    )
  }

  if (s.designVariant === 'material') {
    return (
      <section className="relative overflow-hidden bg-ink text-white">
        <div className="pointer-events-none absolute right-0 top-0 h-full w-1/2 bg-gradient-to-l from-red/25 to-transparent" aria-hidden />
        <div className="container-site relative grid gap-14 pb-20 pt-40 lg:grid-cols-12 lg:items-center lg:pb-28 lg:pt-48">
          <div className="lg:col-span-6">
            <Breadcrumbs items={crumbsFor(s)} className="mb-10" />
            {s.heroEyebrow && <p className="eyebrow mb-7 text-white/65">{s.heroEyebrow}</p>}
            <h1 className="text-h1 font-semibold tracking-[-0.03em]">{heading}</h1>
            <p className="mt-8 max-w-xl text-lg leading-relaxed text-white/65">{s.heroIntro}</p>
            <div className="mt-10">{cta}</div>
          </div>
          <div className="grid grid-cols-6 grid-rows-6 gap-3 lg:col-span-6 lg:h-[34rem]">
            <MediaImage media={s.heroImage} className="col-span-4 row-span-6 min-h-80 rounded-[3px]" priority sizes="40vw" placeholderLabel="Packaging samples" />
            <div className="col-span-2 row-span-2 rounded-[3px] bg-red" aria-hidden />
            <div className="col-span-2 row-span-2 rounded-[3px] bg-white" aria-hidden />
            <div className="col-span-2 row-span-2 rounded-[3px] border border-white/15 bg-charcoal" aria-hidden />
          </div>
        </div>
      </section>
    )
  }

  // 'split' (default)
  return (
    <section className="relative overflow-hidden bg-ink text-white">
      <div className="pointer-events-none absolute inset-0 blueprint opacity-60" aria-hidden />
      <div className="container-site relative grid gap-14 pb-20 pt-40 lg:grid-cols-12 lg:pb-28 lg:pt-48">
        <div className="lg:col-span-7">
          <Breadcrumbs items={crumbsFor(s)} className="mb-10" />
          {s.heroEyebrow && <p className="eyebrow mb-7 text-white/65">{s.heroEyebrow}</p>}
          <h1 className="text-h1 font-semibold tracking-[-0.03em]">{heading}</h1>
          <p className="mt-8 max-w-xl text-lg leading-relaxed text-white/65">{s.heroIntro}</p>
          <div className="mt-10">{cta}</div>
        </div>
        <div className="relative lg:col-span-5">
          <MediaImage media={s.heroImage} className="aspect-[4/5] rounded-[3px]" priority sizes="(min-width:1024px) 40vw, 100vw" placeholderLabel="Private label production" />
          <div className="absolute -bottom-6 -left-6 hidden h-32 w-32 border-b-2 border-l-2 border-red lg:block" aria-hidden />
        </div>
      </div>
    </section>
  )
}

/* ── Section renderers ─────────────────────────────────────── */
const NumberedList = ({ items, dark }: { items: Point[]; dark?: boolean }) => (
  <ol className={cn('divide-y border-y', dark ? 'divide-white/10 border-white/10' : 'divide-ink/10 border-ink/10')}>
    {items.map((p, i) => (
      <li key={p.id ?? i} className="grid gap-4 py-8 md:grid-cols-12" data-reveal>
        <span className="text-sm font-semibold tabular-nums text-red md:col-span-1">{String(i + 1).padStart(2, '0')}</span>
        <h3 className={cn('text-xl font-semibold md:col-span-4', dark && 'text-white')}>{p.title}</h3>
        {p.description && <p className={cn('leading-relaxed md:col-span-7', dark ? 'text-white/60' : 'text-ink/60')}>{p.description}</p>}
      </li>
    ))}
  </ol>
)

const CardGrid = ({ items, dark }: { items: Point[]; dark?: boolean }) => (
  <ul className={cn('grid gap-px overflow-hidden rounded-[3px] border md:grid-cols-2 lg:grid-cols-3', dark ? 'border-white/10 bg-white/10' : 'border-ink/10 bg-ink/10')}>
    {items.map((p, i) => (
      <li key={p.id ?? i} className={cn('group relative p-8 lg:p-10', dark ? 'bg-ink' : 'bg-white')} data-reveal style={{ ['--reveal-delay' as string]: `${(i % 3) * 70}ms` }}>
        <span className="absolute left-0 top-0 h-[2px] w-0 bg-red transition-all duration-700 group-hover:w-full" aria-hidden />
        <h3 className={cn('text-lg font-semibold', dark && 'text-white')}>{p.title}</h3>
        {p.description && <p className={cn('mt-3 leading-relaxed', dark ? 'text-white/60' : 'text-ink/60')}>{p.description}</p>}
      </li>
    ))}
  </ul>
)

const ProcessRail = ({ items }: { items: Point[] }) => (
  <ol className="grid gap-4 md:grid-cols-2 lg:grid-flow-col lg:auto-cols-fr lg:grid-cols-none">
    {items.map((p, i) => (
      <li key={p.id ?? i} className="relative border-t-2 border-ink/10 pt-6" data-reveal style={{ ['--reveal-delay' as string]: `${i * 80}ms` }}>
        <span className="absolute -top-[2px] left-0 h-[2px] w-12 bg-red" aria-hidden />
        <span className="text-xs font-semibold uppercase tracking-[0.24em] text-ink/40">Step {i + 1}</span>
        <h3 className="mt-3 text-lg font-semibold">{p.title}</h3>
        {p.description && <p className="mt-2 text-[0.95rem] leading-relaxed text-ink/60">{p.description}</p>}
      </li>
    ))}
  </ol>
)

/* ── Template ──────────────────────────────────────────────── */
export const ServiceTemplate = async ({ service: s }: { service: Service }) => {
  const [settings, allServices] = await Promise.all([getSettings(), getServices()])
  const faqs = (s.faqs ?? []).filter((f): f is Faq => typeof f === 'object' && f !== null)
  const related = ((s.relatedServices ?? []).filter((r): r is Service => typeof r === 'object' && r !== null && r._status !== 'draft').length
    ? (s.relatedServices as Service[]).filter((r) => typeof r === 'object' && r._status !== 'draft')
    : allServices.filter((x) => x.id !== s.id)
  ).slice(0, 3)
  const variant = s.designVariant || 'split'

  return (
    <>
      <Hero s={s} whatsapp={settings.whatsappUrl} />

      {/* Introduction with a direct answer for answer engines */}
      <section className="py-24 lg:py-32">
        <div className="container-site grid gap-14 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <SectionHeading eyebrow="Introduction" heading={s.introHeading || `What is ${s.title.replace(/^an?\s/i, '').toLowerCase()}?`} />
          </div>
          <div className="lg:col-span-7" data-reveal>
            {s.answerSummary && (
              <p className="mb-8 border-l-2 border-red pl-6 text-xl font-medium leading-relaxed text-ink">{s.answerSummary}</p>
            )}
            <RichText data={s.intro} />
          </div>
        </div>
      </section>

      {/* Overview */}
      {!!s.overview?.length && (
        <section className={cn('py-24 lg:py-32', variant === 'immersive' ? 'bg-ink text-white' : 'bg-smoke')}>
          <div className="container-site">
            <SectionHeading eyebrow="Service overview" heading={s.overviewHeading} dark={variant === 'immersive'} className="mb-14 max-w-3xl" />
            {variant === 'split' || variant === 'editorial' ? (
              <NumberedList items={s.overview} />
            ) : (
              <CardGrid items={s.overview} dark={variant === 'immersive'} />
            )}
          </div>
        </section>
      )}

      {/* Capabilities */}
      {!!s.capabilities?.length && (
        <section className={cn('relative overflow-hidden py-24 lg:py-32', variant === 'immersive' ? 'bg-white' : 'bg-ink text-white')}>
          {variant !== 'immersive' && <div className="pointer-events-none absolute inset-0 blueprint opacity-40" aria-hidden />}
          <div className="container-site relative">
            <SectionHeading eyebrow="Manufacturing capabilities" heading={s.capabilitiesHeading} intro={s.capabilitiesIntro} dark={variant !== 'immersive'} align="split" className="mb-14" />
            {variant === 'immersive' ? <NumberedList items={s.capabilities} /> : <CardGrid items={s.capabilities} dark />}
          </div>
        </section>
      )}

      {/* Process */}
      {!!s.process?.length && (
        <section className="py-24 lg:py-32">
          <div className="container-site">
            <SectionHeading eyebrow="How it works" heading={s.processHeading} className="mb-14 max-w-3xl" />
            <ProcessRail items={s.process} />
          </div>
        </section>
      )}

      {/* Packaging & quality */}
      <section className="bg-smoke py-24 lg:py-32">
        <div className="container-site grid gap-16 lg:grid-cols-2">
          <div data-reveal>
            {s.packagingImage ? (
              <MediaImage media={s.packagingImage} className="mb-10 aspect-[16/10] rounded-[3px]" sizes="(min-width:1024px) 50vw, 100vw" />
            ) : null}
            <p className="eyebrow mb-6 text-ink/60">Packaging & customisation</p>
            <h2 className="text-h3 font-semibold">{s.packagingHeading || 'Packaging and customisation'}</h2>
            <div className="mt-6"><RichText data={s.packaging} /></div>
          </div>
          <div className="lg:border-l lg:border-ink/10 lg:pl-16" data-reveal>
            <p className="eyebrow mb-6 text-ink/60">Quality management</p>
            <h2 className="text-h3 font-semibold">{s.qualityHeading || 'Quality management'}</h2>
            <div className="mt-6"><RichText data={s.quality} /></div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      {faqs.length > 0 && (
        <section className="py-24 lg:py-32">
          <div className="container-site">
            <FAQList items={faqs.map((f) => ({ question: f.question, answer: f.answer }))} heading={`${s.shortTitle || s.title}: common questions`} withSchema={Boolean(settings.faqSchema)} />
          </div>
        </section>
      )}

      {/* Related services */}
      {related.length > 0 && (
        <section className="border-t border-ink/10 py-20">
          <div className="container-site">
            <p className="eyebrow mb-10 text-ink/60">Related services</p>
            <ul className="grid gap-4 md:grid-cols-3">
              {related.map((r) => (
                <li key={r.id}>
                  <Link href={paths.service(r.slug)} className="group flex h-full flex-col justify-between gap-8 rounded-[3px] border border-ink/10 p-7 transition-colors hover:border-ink hover:bg-ink hover:text-white">
                    <span className="text-xl font-semibold">{r.title}</span>
                    <span className="flex items-center justify-between text-sm opacity-70">
                      Explore Service <ArrowUpRight className="size-4 text-red" aria-hidden />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <CTASection heading={s.ctaHeading} text={s.ctaText} label={s.ctaLabel} />
      <JsonLd data={graph(serviceSchema({ name: s.title, description: s.answerSummary || s.excerpt, path: paths.service(s.slug), image: s.heroImage || s.cardImage }))} />
    </>
  )
}
