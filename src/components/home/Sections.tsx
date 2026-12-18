import { ArrowRight, ArrowUpRight, Check } from 'lucide-react'
import Link from 'next/link'

import { paths } from '@/lib/paths'
import { getApprovedStats, getContinents, getLatestPosts, getProducts, getServices } from '@/lib/payload'
import { asMedia } from '@/lib/utils'
import type { Homepage } from '@/payload-types'

import { PostCard } from '../cards/PostCard'
import { ProductGrid } from '../cards/ProductCard'
import { ServiceGrid } from '../cards/ServiceGrid'
import { Button } from '../ui/Button'
import { MediaImage } from '../ui/MediaImage'
import { RichText } from '../ui/RichText'
import { SectionHeading } from '../ui/SectionHeading'
import { WorldMap } from '../ui/WorldMap'
import { ProcessTimeline } from './ProcessTimeline'
import { StatCounter } from './StatCounter'

type S = { home: Homepage }

/* 2 ─ Company introduction: split screen with layered imagery */
export const IntroSection = ({ home }: S) => (
  <section className="relative overflow-hidden bg-white py-24 lg:py-40" aria-labelledby="intro-heading">
    <div className="container-site grid gap-16 lg:grid-cols-12 lg:gap-20">
      <div className="relative lg:col-span-6" data-reveal>
        <div className="relative aspect-[4/5] w-[86%]">
          <MediaImage media={home.introImage} className="absolute inset-0 rounded-[3px]" sizes="(min-width:1024px) 40vw, 90vw" placeholderLabel="Facility photography" />
        </div>
        <div className="absolute bottom-[-8%] right-0 aspect-square w-[46%] border-[10px] border-white shadow-2xl">
          <MediaImage media={home.introSecondaryImage} className="absolute inset-0" sizes="25vw" placeholderLabel="Production detail" />
        </div>
        <div className="absolute -left-4 top-10 hidden h-40 w-px bg-red lg:block" aria-hidden />
      </div>
      <div className="flex flex-col justify-center lg:col-span-6">
        <div data-reveal>
          {home.introEyebrow && <p className="eyebrow mb-7 text-ink/60">{home.introEyebrow}</p>}
          <h2 id="intro-heading" className="text-h2 font-semibold tracking-[-0.02em]">{home.introHeading}</h2>
        </div>
        <div className="mt-8" data-reveal>
          <RichText data={home.introBody} className="text-ink/70" />
        </div>
        {!!home.introPoints?.length && (
          <ul className="mt-12 grid gap-px overflow-hidden rounded-[3px] border border-ink/10 bg-ink/10 sm:grid-cols-2">
            {home.introPoints.map((p, i) => (
              <li key={i} className="bg-white p-6" data-reveal style={{ ['--reveal-delay' as string]: `${i * 70}ms` }}>
                <Check className="mb-4 size-5 text-red" aria-hidden />
                <h3 className="font-semibold">{p.title}</h3>
                {p.text && <p className="mt-2 text-sm leading-relaxed text-ink/60">{p.text}</p>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  </section>
)

/* 3 ─ Services: asymmetric grid */
export const ServicesSection = async ({ home }: S) => {
  const services = await getServices()
  if (!services.length) return null
  return (
    <section className="bg-smoke py-24 lg:py-36" aria-labelledby="services-heading">
      <div className="container-site">
        <SectionHeading
          eyebrow={home.servicesEyebrow}
          heading={home.servicesHeading}
          intro={home.servicesIntro}
          align="split"
          action={<Button href={paths.services()} variant="outline">View all services</Button>}
          className="mb-16"
        />
        <ServiceGrid services={services} />
      </div>
    </section>
  )
}

/* 4 ─ Capabilities: sticky intro + visual storytelling rows */
export const CapabilitiesSection = async ({ home }: S) => {
  const stats = await getApprovedStats('capabilities')
  const items = home.capabilities ?? []
  return (
    <section id="capabilities" className="grain relative scroll-mt-20 overflow-hidden bg-ink py-24 text-white lg:py-40" aria-labelledby="capabilities-heading">
      <div className="pointer-events-none absolute inset-0 blueprint opacity-40" aria-hidden />
      <div className="container-site relative grid gap-16 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <div className="lg:sticky lg:top-32" data-reveal>
            {home.capabilitiesEyebrow && <p className="eyebrow mb-7 text-white/60">{home.capabilitiesEyebrow}</p>}
            <h2 id="capabilities-heading" className="text-h2 font-semibold tracking-[-0.02em]">{home.capabilitiesHeading}</h2>
            {home.capabilitiesIntro && <p className="mt-7 text-white/60 lg:text-lg">{home.capabilitiesIntro}</p>}
            {stats.length > 0 && (
              <dl className="mt-12 grid grid-cols-2 gap-6 border-t border-white/10 pt-8">
                {stats.map((s) => (
                  <div key={s.id}>
                    <dd className="text-4xl font-semibold text-white"><StatCounter value={s.value} prefix={s.prefix} suffix={s.suffix} /></dd>
                    <dt className="mt-2 text-xs uppercase tracking-[0.18em] text-white/50">{s.label}</dt>
                  </div>
                ))}
              </dl>
            )}
          </div>
        </div>
        <ol className="space-y-4 lg:col-span-8">
          {items.map((c, i) => (
            <li key={i} className="group grid overflow-hidden rounded-[3px] border border-white/10 bg-white/[0.02] transition-colors duration-700 hover:border-white/25 md:grid-cols-5" data-reveal>
              <div className="relative min-h-52 md:col-span-2">
                <MediaImage media={c.image} className="absolute inset-0 transition-transform duration-[1200ms] ease-premium group-hover:scale-105" sizes="(min-width:1024px) 25vw, 100vw" placeholderLabel={c.title} />
              </div>
              <div className="flex flex-col justify-center p-7 md:col-span-3 lg:p-10">
                <span className="text-xs font-semibold tabular-nums tracking-[0.2em] text-red">{String(i + 1).padStart(2, '0')}</span>
                <h3 className="mt-4 text-2xl font-semibold">{c.title}</h3>
                {c.text && <p className="mt-3 leading-relaxed text-white/60">{c.text}</p>}
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

/* 5 ─ Brands portfolio */
export const BrandsSection = async ({ home }: S) => {
  const products = await getProducts(home.brandsLimit ?? 10)
  if (!products.length) return null
  return (
    <section className="bg-white py-24 lg:py-36" aria-labelledby="brands-heading">
      <div className="container-site">
        <SectionHeading
          eyebrow={home.brandsEyebrow}
          heading={home.brandsHeading}
          intro={home.brandsIntro}
          align="split"
          action={<Button href={paths.brands()} variant="outline">View full portfolio</Button>}
          className="mb-14"
        />
        <ProductGrid products={products} />
      </div>
    </section>
  )
}

/* 6 ─ Why General Tobacco Karachi */
export const WhySection = ({ home }: S) => {
  const pillars = home.whyPillars ?? []
  if (!pillars.length) return null
  return (
    <section className="relative bg-smoke py-24 lg:py-36" aria-labelledby="why-heading">
      <div className="container-site">
        <SectionHeading eyebrow={home.whyEyebrow} heading={home.whyHeading} intro={home.whyIntro} className="mb-16 max-w-3xl" />
        <ul className="grid gap-px overflow-hidden rounded-[3px] border border-ink/10 bg-ink/10 md:grid-cols-2 lg:grid-cols-3">
          {pillars.map((p, i) => (
            <li key={i} className="group relative bg-smoke p-8 transition-colors duration-700 hover:bg-white lg:p-10" data-reveal style={{ ['--reveal-delay' as string]: `${(i % 3) * 80}ms` }}>
              <span className="absolute left-0 top-0 h-[2px] w-0 bg-red transition-all duration-700 ease-premium group-hover:w-full" aria-hidden />
              <span className="text-5xl font-semibold tabular-nums text-ink/[0.08] transition-colors duration-700 group-hover:text-red/20">{String(i + 1).padStart(2, '0')}</span>
              <h3 className="mt-6 text-xl font-semibold">{p.title}</h3>
              {p.text && <p className="mt-3 leading-relaxed text-ink/60">{p.text}</p>}
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

/* 7 ─ Global export network */
export const ExportSection = async ({ home }: S) => {
  const continents = await getContinents()
  return (
    <section className="relative overflow-hidden bg-ink py-24 text-white lg:py-36" aria-labelledby="export-heading">
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[40rem] w-[70rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-red/10 blur-[140px]" aria-hidden />
      <div className="container-site relative">
        <SectionHeading eyebrow={home.exportsEyebrow} heading={home.exportsHeading} intro={home.exportsIntro} dark align="split" className="mb-12" action={<Button href={paths.exports()} variant="outlineDark">Global export overview</Button>} />
        <WorldMap
          className="my-10"
          regions={continents.map((c) => ({ region: c.mapRegion || c.slug, name: c.name, href: paths.continent(c.slug), countryCount: c.countryList.length }))}
        />
        <ul className="grid grid-cols-2 gap-px overflow-hidden rounded-[3px] border border-white/10 bg-white/10 sm:grid-cols-4 lg:grid-cols-7">
          {continents.map((c) => (
            <li key={c.id}>
              <Link href={paths.continent(c.slug)} className="group flex h-full flex-col justify-between gap-6 bg-ink p-5 transition-colors hover:bg-[#1a1a1a]">
                <span className="text-sm font-medium">{c.name}</span>
                <span className="flex items-center justify-between text-xs text-white/45">
                  {c.countryList.length > 0 ? `${c.countryList.length} ${c.countryList.length === 1 ? 'page' : 'pages'}` : 'Overview'}
                  <ArrowUpRight className="size-4 text-red opacity-0 transition-opacity group-hover:opacity-100" aria-hidden />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

/* 8 ─ Manufacturing process */
export const ProcessSection = ({ home }: S) => {
  const steps = (home.processSteps ?? []).map((s) => {
    const img = asMedia(s.image)
    return { title: s.title, text: s.text, image: img?.url ? { url: img.sizes?.card?.url || img.url, alt: img.alt } : null }
  })
  if (!steps.length) return null
  return (
    <section className="relative bg-[#0e0e0e] py-24 text-white lg:py-36" aria-labelledby="process-heading">
      <div className="container-site">
        <SectionHeading eyebrow={home.processEyebrow} heading={home.processHeading} intro={home.processIntro} dark align="center" className="mb-20" />
        <div className="mx-auto max-w-5xl">
          <ProcessTimeline steps={steps} />
        </div>
      </div>
    </section>
  )
}

/* 9 ─ Company experience (stats appear only when approved) */
export const ExperienceSection = async ({ home }: S) => {
  const stats = await getApprovedStats('experience')
  return (
    <section className="relative overflow-hidden bg-white py-24 lg:py-40" aria-labelledby="experience-heading">
      <div className="container-site grid gap-16 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-6" data-reveal>
          {home.experienceEyebrow && <p className="eyebrow mb-7 text-ink/60">{home.experienceEyebrow}</p>}
          <h2 id="experience-heading" className="text-h2 font-semibold tracking-[-0.02em]">{home.experienceHeading}</h2>
          {home.experienceText && <p className="mt-8 max-w-xl text-lg leading-relaxed text-ink/65">{home.experienceText}</p>}
          <div className="mt-10">
            <Button href={paths.about()} variant="outline">About our company</Button>
          </div>
        </div>
        <div className="lg:col-span-6">
          {stats.length > 0 ? (
            <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-[3px] border border-ink/10 bg-ink/10">
              {stats.map((s, i) => (
                <div key={s.id} className="flex flex-col-reverse bg-white p-8 lg:p-10" data-reveal style={{ ['--reveal-delay' as string]: `${i * 80}ms` }}>
                  <dt className="mt-3 text-sm text-ink/60">{s.label}</dt>
                  <dd className="text-5xl font-semibold tracking-[-0.03em] text-ink lg:text-6xl">
                    <StatCounter value={s.value} prefix={s.prefix} suffix={s.suffix} />
                  </dd>
                </div>
              ))}
            </dl>
          ) : (
            <div className="relative aspect-[5/4]" data-reveal>
              <MediaImage media={home.experienceImage} className="absolute inset-0 rounded-[3px]" sizes="(min-width:1024px) 45vw, 100vw" placeholderLabel="Company photography" />
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

/* 10 ─ Insights */
export const InsightsSection = async ({ home }: S) => {
  const posts = await getLatestPosts(home.blogCount ?? 3)
  if (!posts.length) return null
  return (
    <section className="border-t border-ink/10 bg-white py-24 lg:py-36" aria-labelledby="insights-heading">
      <div className="container-site">
        <SectionHeading
          eyebrow={home.blogEyebrow}
          heading={home.blogHeading}
          align="split"
          action={
            <Link href={paths.blog()} className="inline-flex items-center gap-2 font-medium hover:text-red">
              All insights <ArrowRight className="size-4" aria-hidden />
            </Link>
          }
          className="mb-14"
        />
        <ul className={`grid gap-10 md:grid-cols-2 ${posts.length >= 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'}`}>
          {posts.map((p, i) => (
            <li key={p.id}>
              <PostCard post={p as never} index={i} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
